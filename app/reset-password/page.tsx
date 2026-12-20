"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { getAuthErrorKind, getAuthErrorMessage } from "@/lib/supabase/auth-errors";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const requestInFlight = useRef(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (requestInFlight.current) return;
    setError("");
    setMessage("");
    if (!isSupabaseConfigured()) {
      setError("Supabase is not configured. Add its URL and anon key to .env.local.");
      return;
    }
    const password = String(new FormData(event.currentTarget).get("password") ?? "");
    requestInFlight.current = true;
    setBusy(true);
    try {
      const { error: updateError } = await createClient().auth.updateUser({ password });
      if (updateError) throw updateError;
      setMessage("Your password has been updated.");
      window.setTimeout(() => {
        router.push("/dashboard");
        router.refresh();
      }, 700);
    } catch (updateError) {
      setError(getAuthErrorMessage(getAuthErrorKind(updateError)));
    } finally {
      requestInFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <Link className="brand" href="/"><span className="brand-mark"><span>R</span></span><span>RAX DERIV BUILDER</span></Link>
        <h1>Choose a new password</h1>
        <form onSubmit={handleSubmit}>
          <div className="field"><label htmlFor="password">New password</label><input id="password" name="password" type="password" minLength={8} autoComplete="new-password" required /></div>
          {error && <p role="alert" className="auth-message auth-error">{error}</p>}
          {message && <p role="status" className="auth-message">{message}</p>}
          <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? "Updating…" : "Update password"}</button>
        </form>
        <div className="auth-links">
          <Link href="/login?mode=recovery">Request a new reset email</Link>
        </div>
      </div>
    </main>
  );
}
