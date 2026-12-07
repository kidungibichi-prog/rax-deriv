import { Suspense } from "react";
import AuthForm from "./auth-form";

export default function Login() {
  return (
    <main className="auth-page">
      <Suspense fallback={<div className="auth-card" aria-busy="true">Loading sign in…</div>}>
        <AuthForm />
      </Suspense>
    </main>
  );
}
