export type AuthErrorKind =
  | "email-not-confirmed"
  | "email-rate-limit"
  | "request-rate-limit"
  | "email-not-authorized"
  | "invalid-credentials"
  | "expired-link"
  | "invalid-link"
  | "weak-password"
  | "network"
  | "unknown";

function getErrorProperties(error: unknown) {
  if (typeof error !== "object" || error === null) {
    return { code: "", message: "", status: undefined as number | undefined, name: "" };
  }

  const record = error as Record<string, unknown>;
  return {
    code: typeof record.code === "string" ? record.code.toLowerCase() : "",
    message: typeof record.message === "string" ? record.message.toLowerCase() : "",
    status: typeof record.status === "number" ? record.status : undefined,
    name: typeof record.name === "string" ? record.name : "",
  };
}

export function getAuthErrorKind(error: unknown): AuthErrorKind {
  const { code, message, status, name } = getErrorProperties(error);

  if (code === "email_not_confirmed" || message.includes("email not confirmed")) {
    return "email-not-confirmed";
  }
  if (code === "over_email_send_rate_limit" || message.includes("email rate limit exceeded")) {
    return "email-rate-limit";
  }
  if (
    code === "over_request_rate_limit" ||
    status === 429 ||
    message.includes("rate limit exceeded") ||
    message.includes("too many requests")
  ) return "request-rate-limit";
  if (code === "email_address_not_authorized") {
    return "email-not-authorized";
  }
  if (code === "invalid_credentials" || message.includes("invalid login credentials")) {
    return "invalid-credentials";
  }
  if (
    code === "otp_expired" ||
    code === "flow_state_expired" ||
    message.includes("expired")
  ) {
    return "expired-link";
  }
  if (
    code === "bad_code_verifier" ||
    code === "flow_state_not_found" ||
    code.startsWith("invalid_") ||
    name === "AuthSessionMissingError" ||
    name === "AuthPKCECodeVerifierMissingError" ||
    message.includes("invalid") ||
    message.includes("already been used")
  ) {
    return "invalid-link";
  }
  if (code === "weak_password" || message.includes("password should")) {
    return "weak-password";
  }
  if (
    name === "TypeError" ||
    message.includes("network") ||
    message.includes("fetch") ||
    message.includes("timeout")
  ) {
    return "network";
  }

  return "unknown";
}

export function getAuthErrorMessage(kind: AuthErrorKind) {
  switch (kind) {
    case "email-not-confirmed":
      return "Your email is not confirmed yet. Open the latest confirmation email or request a fresh link below.";
    case "email-rate-limit":
      return "Supabase has temporarily rate-limited email requests. The 60-second app cooldown is only a local guard; the server-side limit may last longer. Wait before requesting another email. If it persists, ask the project owner to check Supabase Auth limits and SMTP.";
    case "request-rate-limit":
      return "Supabase Auth is temporarily rate-limiting requests. The app countdown is only a local cooldown and does not clear the server-side limit. Wait before trying again.";
    case "email-not-authorized":
      return "This Supabase project cannot send email to this address yet. The project owner needs to configure email delivery for this recipient.";
    case "invalid-credentials":
      return "The email or password is incorrect. Check your details and try again.";
    case "expired-link":
      return "This link has expired. Request a new email and open the newest link in the same browser where you started.";
    case "invalid-link":
      return "This link is invalid, already used, or was opened in a different browser. Request a fresh email and open it in the browser where you started.";
    case "weak-password":
      return "Choose a stronger password that meets the project’s password requirements.";
    case "network":
      return "We could not reach the authentication service. Check your connection and try again.";
    default:
      return "We could not complete that request. Please try again.";
  }
}
