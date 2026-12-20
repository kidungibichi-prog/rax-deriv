import { resolveTxt } from "node:dns/promises";
import { getVerificationHostname } from "./custom-domains";

export type DomainDnsRecord = {
  type: "TXT" | "CNAME" | "A";
  name: string;
  value: string;
  reason?: string;
};

export type DomainProviderRegistration = {
  providerDomainId: string | null;
  dnsCnameTarget: string | null;
  dnsRecords: DomainDnsRecord[];
  error: string | null;
};

export type DomainProviderCheck = {
  dnsVerified: boolean;
  sslStatus: "pending" | "provisioning" | "active" | "failed";
  dnsRecords: DomainDnsRecord[];
  error: string | null;
};

export interface DomainProvider {
  name: "staging" | "vercel";
  register(hostname: string, verificationToken: string): Promise<DomainProviderRegistration>;
  check(hostname: string, verificationToken: string): Promise<DomainProviderCheck>;
  remove(providerDomainId: string | null): Promise<{ error: string | null }>;
}

export class StagingDomainProvider implements DomainProvider {
  name = "staging" as const;

  async register(hostname: string, verificationToken: string): Promise<DomainProviderRegistration> {
    void verificationToken;
    return {
      providerDomainId: null,
      dnsCnameTarget: "staging.raxderivbuilder.local",
      dnsRecords: [{
        type: "TXT",
        name: getVerificationHostname(hostname),
        value: verificationToken,
        reason: "Staging DNS verification",
      }],
      error: null,
    };
  }

  async check(hostname: string, verificationToken: string): Promise<DomainProviderCheck> {
    try {
      const records = await resolveTxt(getVerificationHostname(hostname));
      const dnsVerified = records.some((parts) => parts.join("").trim() === verificationToken);
      if (!dnsVerified) {
        return {
          dnsVerified: false,
          sslStatus: "pending",
          dnsRecords: [],
          error: "The TXT verification record was not found or has not propagated yet.",
        };
      }
      return {
        dnsVerified: true,
        sslStatus: "provisioning",
        dnsRecords: [],
        error: null,
      };
    } catch (error) {
      const code = error instanceof Error && "code" in error ? String(error.code) : "";
      return {
        dnsVerified: false,
        sslStatus: "pending",
        dnsRecords: [],
        error: code === "ENODATA" || code === "ENOTFOUND"
          ? "The TXT verification record was not found yet."
          : "DNS verification could not be completed. Try again later.",
      };
    }
  }

  async remove(providerDomainId: string | null): Promise<{ error: string | null }> {
    void providerDomainId;
    return { error: null };
  }
}

type VercelDomainResponse = {
  name?: string;
  apexName?: string;
  projectId?: string;
  verified?: boolean;
  verification?: Array<{
    type?: string;
    domain?: string;
    value?: string;
    reason?: string;
  }>;
  error?: { code?: string; message?: string };
};

type VercelConfigResponse = {
  misconfigured?: boolean;
  configuredBy?: string | null;
  cnames?: string[];
  aValues?: string[];
  http?: boolean;
  https?: boolean;
};

export class VercelDomainProvider implements DomainProvider {
  name = "vercel" as const;
  private readonly token: string;
  private readonly teamId: string | null;
  private readonly projectId: string;

  constructor() {
    this.token = process.env.VERCEL_TOKEN?.trim() ?? "";
    this.teamId = process.env.VERCEL_TEAM_ID?.trim() || null;
    this.projectId = process.env.VERCEL_PROJECT_ID?.trim() ?? "";
  }

  private getConfigurationError(): string | null {
    if (!this.token) return "VERCEL_TOKEN is not configured.";
    if (!this.projectId) return "VERCEL_PROJECT_ID is not configured.";
    return null;
  }

  private teamQuery(): string {
    return this.teamId ? `?teamId=${encodeURIComponent(this.teamId)}` : "";
  }

  private headers(): Record<string, string> {
    return {
      Authorization: `Bearer ${this.token}`,
      "Content-Type": "application/json",
    };
  }

  private async readJson(response: Response): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
    let data: Record<string, unknown> = {};
    try {
      data = await response.json() as Record<string, unknown>;
    } catch {
      data = {};
    }
    return { ok: response.ok, status: response.status, data };
  }

  private getApiError(data: Record<string, unknown>, fallback: string): string {
    const error = data.error;
    if (typeof error === "object" && error !== null && "message" in error) {
      const message = (error as { message?: unknown }).message;
      if (typeof message === "string" && message.length > 0) return message;
    }
    if (typeof data.message === "string" && data.message.length > 0) return data.message;
    return fallback;
  }

  private mapVerification(data: VercelDomainResponse): DomainDnsRecord[] {
    return (data.verification ?? [])
      .filter((item) => item.type === "TXT" || item.type === "CNAME" || item.type === "A")
      .map((item) => ({
        type: item.type as "TXT" | "CNAME" | "A",
        name: item.domain ?? "",
        value: item.value ?? "",
        reason: item.reason,
      }));
  }

  async register(hostname: string, verificationToken: string): Promise<DomainProviderRegistration> {
    void verificationToken;
    const configurationError = this.getConfigurationError();
    if (configurationError) {
      return { providerDomainId: null, dnsCnameTarget: null, dnsRecords: [], error: configurationError };
    }

    const url = `https://api.vercel.com/v10/projects/${encodeURIComponent(this.projectId)}/domains${this.teamQuery()}`;
    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: this.headers(),
        body: JSON.stringify({ name: hostname }),
        cache: "no-store",
      });
    } catch {
      return { providerDomainId: null, dnsCnameTarget: null, dnsRecords: [], error: "Vercel could not be reached." };
    }

    const result = await this.readJson(response);
    if (!result.ok) {
      return {
        providerDomainId: null,
        dnsCnameTarget: null,
        dnsRecords: [],
        error: this.getApiError(result.data, `Vercel domain registration failed (${result.status}).`),
      };
    }

    const data = result.data as unknown as VercelDomainResponse;
    const dnsRecords = this.mapVerification(data);
    return {
      providerDomainId: typeof data.name === "string" ? data.name : hostname,
      dnsCnameTarget: typeof data.apexName === "string" ? data.apexName : null,
      dnsRecords,
      error: null,
    };
  }

  async check(hostname: string, verificationToken: string): Promise<DomainProviderCheck> {
    void verificationToken;
    const configurationError = this.getConfigurationError();
    if (configurationError) {
      return { dnsVerified: false, sslStatus: "pending", dnsRecords: [], error: configurationError };
    }

    const team = this.teamQuery();
    const getUrl = `https://api.vercel.com/v9/projects/${encodeURIComponent(this.projectId)}/domains/${encodeURIComponent(hostname)}${team}`;

    let getResponse: Response;
    try {
      getResponse = await fetch(getUrl, { headers: this.headers(), cache: "no-store" });
    } catch {
      return { dnsVerified: false, sslStatus: "pending", dnsRecords: [], error: "Vercel could not be reached." };
    }

    const getResult = await this.readJson(getResponse);
    if (!getResult.ok) {
      return {
        dnsVerified: false,
        sslStatus: "pending",
        dnsRecords: [],
        error: this.getApiError(getResult.data, `Vercel domain check failed (${getResult.status}).`),
      };
    }

    const domain = getResult.data as unknown as VercelDomainResponse;
    const dnsRecords = this.mapVerification(domain);
    let verified = domain.verified === true;

    if (!verified) {
      const verifyUrl = `https://api.vercel.com/v9/projects/${encodeURIComponent(this.projectId)}/domains/${encodeURIComponent(hostname)}/verify${this.teamQuery()}`;
      let verifyResponse: Response;
      try {
        verifyResponse = await fetch(verifyUrl, {
          method: "POST",
          headers: this.headers(),
          cache: "no-store",
        });
      } catch {
        return { dnsVerified: false, sslStatus: "pending", dnsRecords, error: "Vercel verification could not be reached." };
      }
      const verifyResult = await this.readJson(verifyResponse);
      if (!verifyResult.ok) {
        return {
          dnsVerified: false,
          sslStatus: "pending",
          dnsRecords,
          error: this.getApiError(verifyResult.data, `Vercel DNS verification failed (${verifyResult.status}).`),
        };
      }
      const verifiedData = verifyResult.data as unknown as VercelDomainResponse;
      verified = verifiedData.verified === true;
    }

    if (!verified) {
      return {
        dnsVerified: false,
        sslStatus: "pending",
        dnsRecords,
        error: "Vercel has not verified the domain DNS configuration yet.",
      };
    }

    const configUrl = `https://api.vercel.com/v6/domains/${encodeURIComponent(hostname)}/config${this.teamQuery()}`;
    let configResponse: Response;
    try {
      configResponse = await fetch(configUrl, { headers: this.headers(), cache: "no-store" });
    } catch {
      return { dnsVerified: true, sslStatus: "provisioning", dnsRecords, error: "Vercel SSL configuration could not be checked." };
    }
    const configResult = await this.readJson(configResponse);
    if (!configResult.ok) {
      return {
        dnsVerified: true,
        sslStatus: "provisioning",
        dnsRecords,
        error: this.getApiError(configResult.data, `Vercel configuration check failed (${configResult.status}).`),
      };
    }
    const config = configResult.data as unknown as VercelConfigResponse;
    if (config.misconfigured === false && config.https === true) {
      return {
        dnsVerified: true,
        sslStatus: "active",
        dnsRecords,
        error: null,
      };
    }
    return {
      dnsVerified: true,
      sslStatus: "provisioning",
      dnsRecords,
      error: "Vercel DNS is verified, but HTTPS/SSL configuration is still provisioning.",
    };
  }

  async remove(providerDomainId: string | null): Promise<{ error: string | null }> {
    const configurationError = this.getConfigurationError();
    if (configurationError) return { error: configurationError };
    if (!providerDomainId) return { error: "Vercel provider domain identifier is missing." };

    const url = `https://api.vercel.com/v9/projects/${encodeURIComponent(this.projectId)}/domains/${encodeURIComponent(providerDomainId)}${this.teamQuery()}`;
    let response: Response;
    try {
      response = await fetch(url, { method: "DELETE", headers: this.headers(), cache: "no-store" });
    } catch {
      return { error: "Vercel could not be reached for domain removal." };
    }
    if (response.ok) return { error: null };
    const result = await this.readJson(response);
    return { error: this.getApiError(result.data, `Vercel domain removal failed (${response.status}).`) };
  }
}

export function getDomainProvider(): DomainProvider {
  if (process.env.DOMAIN_PROVIDER?.trim().toLowerCase() === "staging") return new StagingDomainProvider();
  return new VercelDomainProvider();
}
