import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { getAuthErrorKind } from "@/lib/supabase/auth-errors";

function getAppOrigin(request: NextRequest) {
  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configuredSiteUrl) {
    const url = new URL(configuredSiteUrl);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      (process.env.NODE_ENV === "production" && url.protocol !== "https:") ||
      url.username ||
      url.password ||
      url.pathname !== "/" ||
      url.search ||
      url.hash
    ) {
      throw new Error("NEXT_PUBLIC_SITE_URL must be an HTTP(S) origin without a path.");
    }
    return url.origin;
  }

  const host = request.headers.get("host");
  if (
    process.env.NODE_ENV !== "production" &&
    (host === "127.0.0.1:3000" || host === "localhost:3000")
  ) {
    return `http://${host}`;
  }
  throw new Error(
    "Set NEXT_PUBLIC_SITE_URL to the canonical app origin before handling authentication callbacks.",
  );
}

function redirectToApp(request: NextRequest, path: string) {
  return NextResponse.redirect(new URL(path, getAppOrigin(request)));
}

function getSafeNextPath(value: string | null) {
  return value === "/reset-password" ? value : "/dashboard";
}

function getEmailOtpType(value: string | null): EmailOtpType | null {
  switch (value) {
    case "signup":
    case "invite":
    case "magiclink":
    case "recovery":
    case "email_change":
    case "email":
      return value;
    default:
      return null;
  }
}

function getCallbackError(
  request: NextRequest,
  isRecovery: boolean,
  error: unknown,
) {
  const kind = getAuthErrorKind(error);
  const expired = kind === "expired-link";
  const code = isRecovery
    ? expired ? "recovery-expired" : "recovery-invalid"
    : expired ? "confirmation-expired" : "confirmation-invalid";
  const url = new URL("/login", getAppOrigin(request));
  url.searchParams.set("error", code);
  return NextResponse.redirect(url);
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = request.nextUrl.searchParams.get("code");
  const tokenHash = params.get("token_hash");
  const tokenType = params.get("type");
  const nextPath = getSafeNextPath(params.get("next"));
  const isRecovery = tokenType === "recovery" || nextPath === "/reset-password";

  if (params.has("error") || params.has("error_code")) {
    const errorCode = params.get("error_code") ?? params.get("error");
    const description = params.get("error_description") ?? "";
    return getCallbackError(request, isRecovery, { code: errorCode, message: description });
  }

  if (!code && !tokenHash) return getCallbackError(request, isRecovery, {});

  let result: Awaited<ReturnType<typeof exchangeCallbackToken>>;
  try {
    result = await exchangeCallbackToken(code, tokenHash, tokenType);
  } catch (error) {
    return getCallbackError(request, isRecovery, error);
  }

  if (result.error) return getCallbackError(request, isRecovery, result.error);

  const destination = isRecovery ? "/reset-password" : "/dashboard?auth=confirmed";
  return redirectToApp(request, destination);
}

async function exchangeCallbackToken(
  code: string | null,
  tokenHash: string | null,
  tokenType: string | null,
) {
  const supabase = await createClient();
  if (tokenHash) return verifyTokenHash(supabase, tokenHash, tokenType);
  if (!code) return { error: { code: "missing_token" } };
  return supabase.auth.exchangeCodeForSession(code);
}

async function verifyTokenHash(
  supabase: Awaited<ReturnType<typeof createClient>>,
  tokenHash: string,
  tokenType: string | null,
) {
  const type = getEmailOtpType(tokenType);
  if (!type) {
    return { error: { code: "invalid_token_type" } };
  }

  return supabase.auth.verifyOtp({
    token_hash: tokenHash,
    type,
  });
}
