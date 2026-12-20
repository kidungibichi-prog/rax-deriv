"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { getAuthErrorKind, getAuthErrorMessage } from "@/lib/supabase/auth-errors";

type AuthMode = "login" | "signup" | "recovery";
const RESEND_COOLDOWN_SECONDS = 60;

function getEmailRedirectTo(next: "/dashboard" | "/reset-password") {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || window.location.origin;
  const redirectUrl = new URL("/auth/callback", siteUrl);
  redirectUrl.searchParams.set("next", next);
  return redirectUrl.toString();
}

function getCallbackError(error: string | null) {
  switch (error) {
    case "confirmation":
    case "confirmation-invalid":
      return "This confirmation link could not be used. Request a fresh link and open it in the same browser where you started.";
    case "confirmation-expired":
      return getAuthErrorMessage("expired-link");
    case "recovery-invalid":
      return "This password-reset link could not be used. Request a new reset email and open it in the same browser.";
    case "recovery-expired":
      return "This password-reset link has expired. Request a new reset email.";
    default:
      return "";
  }
}

export default function AuthForm({ initialMode = "login" }: { initialMode?: AuthMode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackError = searchParams.get("error");
  const recoveryError = callbackError?.startsWith("recovery-") ?? false;
  const [mode, setMode] = useState<AuthMode>(
    recoveryError || searchParams.get("mode") === "recovery" ? "recovery" : initialMode,
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(() => getCallbackError(callbackError));
  const [email, setEmail] = useState("");
  const [showResend, setShowResend] = useState(Boolean(callbackError && !recoveryError));
  const [resendCooldown, setResendCooldown] = useState(0);
  const [cooldownEmail, setCooldownEmail] = useState("");
  const requestInFlight = useRef(false);
  const cooldownApplies =
    resendCooldown > 0 && email.trim().toLowerCase() === cooldownEmail;

  useEffect(() => {
    if (resendCooldown === 0) return;
    const timer = window.setTimeout(
      () => setResendCooldown((remaining) => Math.max(0, remaining - 1)),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  function clearFeedback() {
    setError("");
    setMessage("");
    setShowResend(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (requestInFlight.current) return;
    if (mode !== "login" && cooldownApplies) return;
    setError("");
    setMessage("");

    if (!isSupabaseConfigured()) {
      setError(
        "Supabase is not configured yet. Add the project URL and anon key to .env.local, then restart the app.",
      );
      return;
    }

    const formData = new FormData(event.currentTarget);
    const submittedEmail = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const fullName = String(formData.get("fullName") ?? "").trim();
    const supabase = createClient();

    requestInFlight.current = true;
    setBusy(true);
    try {
      if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email: submittedEmail,
          password,
          options: {
            data: { full_name: fullName },
            emailRedirectTo: getEmailRedirectTo("/dashboard"),
          },
        });
        if (authError) throw authError;
        if (data.session) {
          router.push("/dashboard");
          router.refresh();
        } else {
          setEmail(submittedEmail);
          setShowResend(true);
          setCooldownEmail(submittedEmail.toLowerCase());
          setResendCooldown(RESEND_COOLDOWN_SECONDS);
          setMessage("If this address can be registered, a confirmation email has been sent. Check your inbox and spam folder, then open the newest link in this same browser.");
        }
      } else if (mode === "recovery") {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(
          submittedEmail,
          {
            redirectTo: getEmailRedirectTo("/reset-password"),
          },
        );
        if (authError) throw authError;
        setMessage("If an account exists for that email, a reset link is on its way.");
        setCooldownEmail(submittedEmail.toLowerCase());
        setResendCooldown(RESEND_COOLDOWN_SECONDS);
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: submittedEmail,
          password,
        });
        if (authError) throw authError;
        router.push("/dashboard?auth=login");
        router.refresh();
      }
    } catch (authError) {
      const kind = getAuthErrorKind(authError);
      setError(getAuthErrorMessage(kind));
      if (kind === "email-not-confirmed") setShowResend(true);
      if (kind === "email-rate-limit" || kind === "request-rate-limit") {
        setCooldownEmail(submittedEmail.toLowerCase());
        setResendCooldown(RESEND_COOLDOWN_SECONDS);
      }
    } finally {
      requestInFlight.current = false;
      setBusy(false);
    }
  }

  async function handleResendConfirmation() {
    if (requestInFlight.current || !email.trim() || cooldownApplies) return;
    if (!isSupabaseConfigured()) {
      setError("Supabase is not configured. Add the project URL and public anon key to .env.local.");
      return;
    }

    requestInFlight.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const { error: resendError } = await createClient().auth.resend({
        type: "signup",
        email: email.trim(),
        options: {
          emailRedirectTo: getEmailRedirectTo("/dashboard"),
        },
      });
      if (resendError) throw resendError;
      setMessage("If this email has an unconfirmed account, a new confirmation email has been sent. Check your inbox and spam folder, then open the newest link in this same browser.");
      setCooldownEmail(email.trim().toLowerCase());
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (resendError) {
      const kind = getAuthErrorKind(resendError);
      setError(getAuthErrorMessage(kind));
      if (kind === "email-rate-limit" || kind === "request-rate-limit") {
        setCooldownEmail(email.trim().toLowerCase());
        setResendCooldown(RESEND_COOLDOWN_SECONDS);
      }
    } finally {
      requestInFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="auth-card">
      <Link className="brand" href="/">
        <span className="brand-mark"><span>R</span></span>
        <span>RAX DERIV BUILDER</span>
      </Link>
      <h1>
        {mode === "login"
          ? "Welcome back"
          : mode === "signup"
            ? "Create your account"
            : "Reset your password"}
      </h1>
      <p style={{ margin: 0, color: "#929daf" }}>
        {mode === "login"
          ? "Sign in to manage your websites."
          : mode === "signup"
            ? "Start building your independent website."
            : "We’ll email you a secure password reset link."}
      </p>
      {!isSupabaseConfigured() && (
        <p className="auth-message auth-warning" role="status">
          Supabase status: Not configured. Add the project URL and anon key to <code>.env.local</code>, then restart the app.
        </p>
      )}
      <form onSubmit={handleSubmit}>
        {mode === "signup" && (
          <div className="field">
            <label htmlFor="fullName">Full name</label>
            <input id="fullName" name="fullName" autoComplete="name" required />
          </div>
        )}
        <div className="field">
          <label htmlFor="email">Email address</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>
        {mode !== "recovery" && (
          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              minLength={mode === "signup" ? 8 : undefined}
              required
            />
          </div>
        )}
        {error && <p role="alert" className="auth-message auth-error">{error}</p>}
        {message && <p role="status" className="auth-message">{message}</p>}
        <button className="btn btn-primary" type="submit" disabled={busy || (mode !== "login" && cooldownApplies)}>
          {busy
            ? "Please wait…"
            : cooldownApplies && mode !== "login"
              ? `Please wait ${resendCooldown}s`
              : mode === "login"
                ? "Sign in"
                : mode === "signup"
                  ? "Create account"
                  : "Send reset link"}
        </button>
        {showResend && mode !== "recovery" && (
          <button
            className="btn btn-ghost"
            type="button"
            onClick={handleResendConfirmation}
            disabled={busy || cooldownApplies || !email.trim()}
          >
            {busy
              ? "Please wait…"
              : cooldownApplies
                ? `Resend available in ${resendCooldown}s`
                : "Resend confirmation email"}
          </button>
        )}
      </form>
      <div className="auth-links">
        {mode === "login" ? (
          <>
            <button type="button" onClick={() => { clearFeedback(); setMode("recovery"); }}>Forgot password?</button>
            <span>New to RAX? <Link href="/signup">Create an account</Link></span>
          </>
        ) : (
          <button type="button" onClick={() => { clearFeedback(); setMode("login"); }}>Back to sign in</button>
        )}
      </div>
    </div>
  );
}
