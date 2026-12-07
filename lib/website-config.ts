export type WebsiteConfig = {
  brandName: string;
  headline: string;
  description: string;
  primaryColor: string;
};

export const defaultWebsiteConfig: WebsiteConfig = {
  brandName: "Your Trading Brand",
  headline: "Trade with clarity.",
  description: "A professional home for your independent trading community.",
  primaryColor: "#4b7cff",
};

export function parseWebsiteConfig(value: unknown): WebsiteConfig {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return defaultWebsiteConfig;
  }
  const config = value as Record<string, unknown>;
  return {
    brandName: typeof config.brandName === "string" ? config.brandName : defaultWebsiteConfig.brandName,
    headline: typeof config.headline === "string" ? config.headline : defaultWebsiteConfig.headline,
    description: typeof config.description === "string" ? config.description : defaultWebsiteConfig.description,
    primaryColor:
      typeof config.primaryColor === "string" && /^#[\da-f]{6}$/i.test(config.primaryColor)
        ? config.primaryColor
        : defaultWebsiteConfig.primaryColor,
  };
}
