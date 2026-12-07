"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

type AuthMode = "login" | "signup" | "recovery";

export default function AuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialError = searchParams.get("error") === "confirmation"
    ? "Email confirmation could not be completed. Request a fresh link or try signing in."
    : "";
  const [mode, setMode] = useState<AuthMode>("login");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(initialError);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!isSupabaseConfigured()) {
      setError(
        "Supabase is not configured yet. Add the project URL and anon key to .env.local, then restart the app.",
      );
      return;
    }

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const fullName = String(formData.get("fullName") ?? "").trim();
    const supabase = createClient();

    setBusy(true);
    try {
      if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
          },
        });
        if (authError) throw authError;
        if (data.session) {
          router.push("/dashboard");
          router.refresh();
        } else {
          setMessage("Check your email to confirm your account, then sign in.");
        }
      } else if (mode === "recovery") {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(
          email,
          {
            redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
          },
        );
        if (authError) throw authError;
        setMessage("If an account exists for that email, a reset link is on its way.");
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (authError) throw authError;
        router.push("/dashboard");
        router.refresh();
      }
    } catch (authError) {
      setError(
        authError instanceof Error
          ? authError.message
          : "Authentication failed. Please try again.",
      );
    } finally {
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
        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy ? "Please wait…" : mode === "login" ? "Sign in" : mode === "signup" ? "Create account" : "Send reset link"}
        </button>
      </form>
      <div className="auth-links">
        {mode === "login" ? (
          <>
            <button type="button" onClick={() => { setError(""); setMessage(""); setMode("recovery"); }}>Forgot password?</button>
            <span>New to RAX? <button type="button" onClick={() => { setError(""); setMessage(""); setMode("signup"); }}>Create an account</button></span>
          </>
        ) : (
          <button type="button" onClick={() => { setError(""); setMessage(""); setMode("login"); }}>Back to sign in</button>
        )}
      </div>
    </div>
  );
}
