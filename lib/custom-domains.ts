import net from "node:net";

export type CustomDomainStatus =
  | "pending"
  | "awaiting_dns"
  | "verifying"
  | "verified"
  | "ssl_provisioning"
  | "active"
  | "failed"
  | "removed";

export type CustomDomainSslStatus =
  | "pending"
  | "provisioning"
  | "active"
  | "failed"
  | "not_required";

export function normalizeCustomDomain(value: unknown): string | null {
  if (typeof value !== "string") return null;
  let candidate = value.trim().toLowerCase();

  if (!candidate || candidate.includes("/") || candidate.includes("\\") ||
    candidate.includes("@") || candidate.includes("?") || candidate.includes("#")) {
    return null;
  }
  if (candidate.includes("*")) return null;

  candidate = candidate.replace(/^\.+|\.+$/g, "");

  if (candidate.endsWith(".") || candidate.includes(":")) return null;
  if (net.isIP(candidate)) return null;

  if (candidate === "localhost" || candidate.endsWith(".localhost") ||
    candidate.endsWith(".local") || candidate.endsWith(".internal") ||
    candidate.endsWith(".lan") || candidate.endsWith(".home") ||
    candidate.endsWith(".invalid") || candidate.endsWith(".test")) {
    return null;
  }

  if (candidate.length > 253) return null;
  const labels = candidate.split(".");
  if (labels.length < 2) return null;
  if (labels.some((label) =>
    !label || label.length > 63 ||
    label.startsWith("-") || label.endsWith("-") ||
    !/^[a-z0-9-]+$/.test(label)
  )) return null;

  return candidate;
}

export function getVerificationHostname(hostname: string): string {
  return `_rax-verification.${hostname}`;
}
