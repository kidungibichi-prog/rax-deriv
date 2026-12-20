import { Suspense } from "react";
import AuthForm from "../login/auth-form";

export default function Signup() {
  return (
    <main className="auth-page">
      <Suspense fallback={<div className="auth-card" aria-busy="true">Loading account creation…</div>}>
        <AuthForm initialMode="signup" />
      </Suspense>
    </main>
  );
}
