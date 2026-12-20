"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const DERIV_PUBLIC_WS_URL = "wss://api.derivws.com/trading/v1/options/ws/public";

type MarketSymbol = {
  underlying_symbol: string;
  underlying_symbol_name: string;
  market: string;
  exchange_is_open: number;
};

type Tick = {
  symbol: string;
  quote: number;
  pip_size: number;
  epoch: number;
};

type DerivMessage = {
  active_symbols?: MarketSymbol[];
  tick?: Tick;
  subscription?: { id?: string };
  error?: { message?: string };
  req_id?: number;
};

export default function DerivMarketData() {
  const [connectionAttempt, setConnectionAttempt] = useState(0);
  const [selectedSymbol, setSelectedSymbol] = useState("R_100");

  return (
    <DerivMarketDataPanel
      key={connectionAttempt}
      selectedSymbol={selectedSymbol}
      onSelectedSymbolChange={setSelectedSymbol}
      onReconnect={() => setConnectionAttempt((attempt) => attempt + 1)}
    />
  );
}

function DerivMarketDataPanel({
  selectedSymbol,
  onSelectedSymbolChange,
  onReconnect,
}: {
  selectedSymbol: string;
  onSelectedSymbolChange: (symbol: string) => void;
  onReconnect: () => void;
}) {
  const socketRef = useRef<WebSocket | null>(null);
  const subscriptionRef = useRef<string | null>(null);
  const selectedSymbolRef = useRef(selectedSymbol);
  const pendingSubscriptionsRef = useRef(new Map<number, string>());
  const requestIdRef = useRef(2);
  const [connection, setConnection] = useState<"connecting" | "connected" | "disconnected">("connecting");
  const [symbols, setSymbols] = useState<MarketSymbol[]>([]);
  const [tick, setTick] = useState<Tick | null>(null);
  const [error, setError] = useState("");

  const subscribeToSymbol = useCallback((socket: WebSocket, symbol: string) => {
    if (
      (subscriptionRef.current && selectedSymbolRef.current === symbol) ||
      [...pendingSubscriptionsRef.current.values()].includes(symbol)
    ) {
      return;
    }

    const requestId = requestIdRef.current++;
    pendingSubscriptionsRef.current.set(requestId, symbol);
    socket.send(JSON.stringify({ ticks: symbol, subscribe: 1, req_id: requestId }));
  }, []);

  useEffect(() => {
    let active = true;
    let reportedError = false;
    const socket = new WebSocket(DERIV_PUBLIC_WS_URL);
    socketRef.current = socket;
    subscriptionRef.current = null;
    pendingSubscriptionsRef.current.clear();

    const connectionTimer = setTimeout(() => {
      if (active && socket.readyState === WebSocket.CONNECTING) {
        reportedError = true;
        setError("Connection timed out. Check your network and try again.");
        socket.close();
      }
    }, 10000);
    const heartbeat = setInterval(() => {
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ ping: 1 }));
      }
    }, 45000);

    socket.addEventListener("open", () => {
      clearTimeout(connectionTimer);
      if (!active) return;
      setConnection("connected");
      socket.send(JSON.stringify({ active_symbols: "brief", req_id: 1 }));
    });

    socket.addEventListener("message", (event: MessageEvent<string>) => {
      if (!active) return;
      let message: DerivMessage;
      try {
        message = JSON.parse(event.data) as DerivMessage;
      } catch {
        reportedError = true;
        if (active) setError("Received an unreadable response from the market data service.");
        return;
      }

      if (message.error) {
        if (typeof message.req_id === "number") {
          pendingSubscriptionsRef.current.delete(message.req_id);
        }
        reportedError = true;
        if (active) setError(message.error.message || "The market data service returned an error.");
        return;
      }

      if (message.active_symbols) {
        if (!Array.isArray(message.active_symbols)) {
          reportedError = true;
          setError("Received an invalid market list from the market data service.");
          return;
        }
        const availableSymbols = message.active_symbols
          .filter((symbol) =>
            typeof symbol?.underlying_symbol === "string" &&
            typeof symbol?.underlying_symbol_name === "string" &&
            /^\w{2,30}$/.test(symbol.underlying_symbol)
          )
          .sort((left, right) => left.underlying_symbol_name.localeCompare(right.underlying_symbol_name));
        if (!active) return;
        setSymbols(availableSymbols);
        const initialSymbol = availableSymbols.find((symbol) => symbol.underlying_symbol === selectedSymbolRef.current)
          ?? availableSymbols.find((symbol) => symbol.underlying_symbol === "R_100")
          ?? availableSymbols[0];
        if (initialSymbol) {
          selectedSymbolRef.current = initialSymbol.underlying_symbol;
          onSelectedSymbolChange(initialSymbol.underlying_symbol);
          subscribeToSymbol(socket, initialSymbol.underlying_symbol);
        } else {
          reportedError = true;
          setError("No market symbols are currently available.");
        }
      }

      if (message.subscription?.id && typeof message.req_id === "number") {
        const requestedSymbol = pendingSubscriptionsRef.current.get(message.req_id);
        pendingSubscriptionsRef.current.delete(message.req_id);
        if (requestedSymbol === selectedSymbolRef.current) {
          subscriptionRef.current = message.subscription.id;
        } else {
          socket.send(JSON.stringify({ forget: message.subscription.id, req_id: requestIdRef.current++ }));
        }
      }

      if (
        message.tick?.symbol &&
        message.tick.symbol === selectedSymbolRef.current &&
        Number.isFinite(message.tick.quote) &&
        Number.isFinite(message.tick.epoch) &&
        Number.isFinite(message.tick.pip_size)
      ) {
        if (!active) return;
        setTick(message.tick);
        setError("");
      }
    });

    socket.addEventListener("error", () => {
      reportedError = true;
      if (active) setError("Could not connect to the market data service. Try again shortly.");
    });

    socket.addEventListener("close", () => {
      clearTimeout(connectionTimer);
      if (!active) return;
      setConnection("disconnected");
      if (!reportedError) {
        setError("The market data connection closed. Reconnect to resume live prices.");
      }
    });

    return () => {
      active = false;
      clearTimeout(connectionTimer);
      clearInterval(heartbeat);
      if (socket.readyState === WebSocket.OPEN && subscriptionRef.current) {
        socket.send(JSON.stringify({ forget: subscriptionRef.current }));
      }
      socket.close();
      if (socketRef.current === socket) socketRef.current = null;
    };
  }, [onSelectedSymbolChange, subscribeToSymbol]);

  function changeSymbol(symbol: string) {
    const socket = socketRef.current;
    if (!socket || socket.readyState !== WebSocket.OPEN || !symbol || symbol === selectedSymbolRef.current) return;

    if (subscriptionRef.current) {
      socket.send(JSON.stringify({ forget: subscriptionRef.current, req_id: requestIdRef.current++ }));
      subscriptionRef.current = null;
    }

    selectedSymbolRef.current = symbol;
    onSelectedSymbolChange(symbol);
    setTick(null);
    setError("");
    subscribeToSymbol(socket, symbol);
  }

  const formattedQuote = tick
    ? tick.quote.toFixed(Math.max(0, Math.min(10, Math.trunc(tick.pip_size))))
    : "Waiting for first tick…";

  return (
    <section className="market-data-card" id="deriv-market-data" aria-labelledby="market-data-title">
      <div className="market-data-heading">
        <div>
          <div className="eyebrow">Public market feed</div>
          <h2 id="market-data-title">Deriv market data</h2>
          <p>Live prices from Deriv’s public feed. No account connection or trading access.</p>
        </div>
        <span className={`market-connection ${connection}`} role="status">
          <span aria-hidden="true" />
          {connection === "connected" ? "Connected" : connection === "connecting" ? "Connecting" : "Disconnected"}
        </span>
      </div>

      <div className="market-data-controls">
        <label htmlFor="market-symbol">Market</label>
        <select
          id="market-symbol"
          value={selectedSymbol}
          onChange={(event) => changeSymbol(event.target.value)}
          disabled={connection !== "connected" || symbols.length === 0}
        >
          {symbols.length === 0 && <option value="">Loading markets…</option>}
          {symbols.map((symbol) => (
            <option key={symbol.underlying_symbol} value={symbol.underlying_symbol}>
              {symbol.underlying_symbol_name} ({symbol.underlying_symbol})
            </option>
          ))}
        </select>
        <button
          className="btn btn-ghost"
          type="button"
          onClick={onReconnect}
          disabled={connection === "connecting"}
        >
          {connection === "connecting" ? "Connecting…" : "Reconnect"}
        </button>
      </div>

      <div className="market-quote" aria-live="polite">
        <span>{tick?.symbol ? symbols.find((symbol) => symbol.underlying_symbol === tick.symbol)?.underlying_symbol_name ?? tick.symbol : "Latest quote"}</span>
        <strong>{formattedQuote}</strong>
        {tick && <time dateTime={new Date(tick.epoch * 1000).toISOString()}>{new Date(tick.epoch * 1000).toLocaleTimeString()}</time>}
      </div>

      {error && <p className="auth-message auth-error" role="alert">{error}</p>}
      <p className="market-data-disclaimer">
        Prices are live market data and not a recommendation to trade. This read-only feature never requests Deriv credentials.
      </p>
    </section>
  );
}
