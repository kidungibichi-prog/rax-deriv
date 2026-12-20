export const websiteTemplates = [
  {
    id: "modern-deriv",
    name: "Modern Deriv Landing Page",
    description: "A bold, dark landing page with clear market and account calls to action.",
    brandName: "Northstar Markets",
    headline: "A clearer view of global markets.",
    descriptionText: "Explore market information and learn more through the official Deriv platform.",
    primaryColor: "#4b8cff",
    backgroundColor: "#0b1220",
    textColor: "#f7f9ff",
    accentBackground: "#111e34",
  },
  {
    id: "deriv-affiliate",
    name: "Deriv Affiliate Website",
    description: "An editorial introduction for independent affiliates and their audiences.",
    brandName: "Market Path",
    headline: "Your independent guide to Deriv.",
    descriptionText: "Learn about platform features, public markets and official account resources.",
    primaryColor: "#e5a944",
    backgroundColor: "#17140f",
    textColor: "#fff8ec",
    accentBackground: "#292116",
  },
  {
    id: "financial-markets",
    name: "Financial Markets Information Website",
    description: "A calm, information-first layout for market education and symbols.",
    brandName: "Open Market Journal",
    headline: "Market information, clearly explained.",
    descriptionText: "Independent educational information about markets and publicly available resources.",
    primaryColor: "#49b8a5",
    backgroundColor: "#0d1919",
    textColor: "#effaf8",
    accentBackground: "#142725",
  },
  {
    id: "minimal-professional",
    name: "Minimal Professional Deriv Website",
    description: "A restrained, professional layout focused on clear navigation and content.",
    brandName: "Meridian Advisory",
    headline: "Independent market information.",
    descriptionText: "A simple starting point for presenting your brand and sharing official resources.",
    primaryColor: "#a1a9ba",
    backgroundColor: "#14161b",
    textColor: "#f4f5f7",
    accentBackground: "#20242b",
  },
] as const;

export type WebsiteTemplateId = (typeof websiteTemplates)[number]["id"];
export type WebsiteSectionType =
  | "header"
  | "hero"
  | "about"
  | "market-information"
  | "market-symbols"
  | "features"
  | "account-cta"
  | "faq"
  | "contact"
  | "footer";
export type SectionAlignment = "left" | "center" | "right";
export type SectionSpacing = "compact" | "standard" | "spacious";
export type DerivSymbol = "R_25" | "R_50" | "R_100";

export type WebsiteSection = {
  id: string;
  type: WebsiteSectionType;
  visible: boolean;
  heading: string;
  body: string;
  imageUrl: string;
  buttonLabel: string;
  buttonHref: string;
  backgroundColor: string;
  textColor: string;
  alignment: SectionAlignment;
  spacing: SectionSpacing;
  items: string[];
};

export type WebsiteConfig = {
  templateId: WebsiteTemplateId;
  brandName: string;
  headline: string;
  description: string;
  primaryColor: string;
  selectedDerivSymbol: DerivSymbol;
  sections: WebsiteSection[];
};

export const websiteSectionTypes: { type: WebsiteSectionType; label: string }[] = [
  { type: "header", label: "Header and navigation" },
  { type: "hero", label: "Hero section" },
  { type: "about", label: "About section" },
  { type: "market-information", label: "Deriv market information" },
  { type: "market-symbols", label: "Market symbols" },
  { type: "features", label: "Features" },
  { type: "account-cta", label: "Account-opening call to action" },
  { type: "faq", label: "FAQ" },
  { type: "contact", label: "Contact" },
  { type: "footer", label: "Footer" },
];

function makeSection(
  type: WebsiteSectionType,
  id: string,
  template: (typeof websiteTemplates)[number],
): WebsiteSection {
  const copy: Record<WebsiteSectionType, Pick<WebsiteSection, "heading" | "body" | "buttonLabel" | "buttonHref" | "items">> = {
    header: {
      heading: template.brandName,
      body: "",
      buttonLabel: "Visit Deriv",
      buttonHref: "https://deriv.com/",
      items: ["About", "Markets", "FAQ"],
    },
    hero: {
      heading: template.headline,
      body: template.descriptionText,
      buttonLabel: "Explore official platform",
      buttonHref: "https://deriv.com/",
      items: [],
    },
    about: {
      heading: "Independent information, built around your audience.",
      body: "Share your perspective and help visitors find official platform information. This website is independently operated and is not affiliated with Deriv.",
      buttonLabel: "",
      buttonHref: "",
      items: [],
    },
    "market-information": {
      heading: "Understand the markets",
      body: "Explore publicly available market information. Prices can change quickly and this content is for information only, not a recommendation to trade.",
      buttonLabel: "View official market information",
      buttonHref: "https://deriv.com/",
      items: [],
    },
    "market-symbols": {
      heading: "Markets to explore",
      body: "A selection of symbols available from the official platform.",
      buttonLabel: "",
      buttonHref: "",
      items: ["Volatility 25 Index · R_25", "Volatility 50 Index · R_50", "Volatility 100 Index · R_100"],
    },
    features: {
      heading: "Explore at your own pace",
      body: "Use official resources to learn about platform features and markets.",
      buttonLabel: "",
      buttonHref: "",
      items: ["Public market information", "Flexible platform access", "Independent educational content"],
    },
    "account-cta": {
      heading: "Visit the official Deriv platform",
      body: "Account eligibility and terms are determined by Deriv. Review the official information before creating an account.",
      buttonLabel: "Continue to Deriv",
      buttonHref: "https://deriv.com/",
      items: [],
    },
    faq: {
      heading: "Frequently asked questions",
      body: "Find current account and platform details in official Deriv resources.",
      buttonLabel: "",
      buttonHref: "",
      items: [
        "Is this an official Deriv website?|No. This is an independently operated third-party website.",
        "Where can I find current platform terms?|Please review the official Deriv website and terms.",
      ],
    },
    contact: {
      heading: "Get in touch",
      body: "Questions about this independent website? Send us a message.",
      buttonLabel: "Email us",
      buttonHref: "mailto:hello@example.com",
      items: ["hello@example.com"],
    },
    footer: {
      heading: template.brandName,
      body: "Independent third-party website. Not affiliated with or endorsed by Deriv.",
      buttonLabel: "",
      buttonHref: "",
      items: ["Privacy", "Terms", "Contact"],
    },
  };

  const accent = type === "hero" || type === "account-cta" ? template.accentBackground : template.backgroundColor;
  return {
    id,
    type,
    visible: true,
    ...copy[type],
    imageUrl: "",
    backgroundColor: accent,
    textColor: template.textColor,
    alignment: type === "header" || type === "footer" ? "left" : "center",
    spacing: type === "header" || type === "footer" ? "compact" : "standard",
  };
}

export function createTemplateConfig(templateId: WebsiteTemplateId = "modern-deriv"): WebsiteConfig {
  const template = websiteTemplates.find((item) => item.id === templateId) ?? websiteTemplates[0];
  const sectionTypesByTemplate: Record<WebsiteTemplateId, WebsiteSectionType[]> = {
    "modern-deriv": [
      "header", "hero", "about", "market-symbols", "features", "account-cta", "faq", "contact", "footer",
    ],
    "deriv-affiliate": [
      "header", "hero", "about", "features", "market-information", "account-cta", "faq", "footer",
    ],
    "financial-markets": [
      "header", "hero", "market-information", "market-symbols", "features", "faq", "contact", "footer",
    ],
    "minimal-professional": [
      "header", "hero", "about", "features", "contact", "footer",
    ],
  };
  const sectionTypes = sectionTypesByTemplate[template.id];

  return {
    templateId: template.id,
    brandName: template.brandName,
    headline: template.headline,
    description: template.descriptionText,
    primaryColor: template.primaryColor,
    selectedDerivSymbol: "R_100",
    sections: sectionTypes.map((type, index) => makeSection(type, `${template.id}-${type}-${index}`, template)),
  };
}

export const defaultWebsiteConfig = createTemplateConfig();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isTemplateId(value: unknown): value is WebsiteTemplateId {
  return websiteTemplates.some((template) => template.id === value);
}

function isSectionType(value: unknown): value is WebsiteSectionType {
  return websiteSectionTypes.some((item) => item.type === value);
}

export function safeWebsiteHref(value: unknown): string {
  if (typeof value !== "string" || value.length > 300) return "";
  const href = value.trim();
  if (href.startsWith("#")) return /^#[a-zA-Z][\w-]{0,60}$/.test(href) ? href : "";
  if (/^(mailto:|tel:)/i.test(href)) return href;
  try {
    const url = new URL(href);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

export function safeWebsiteImageUrl(value: unknown): string {
  if (typeof value !== "string" || value.length > 1000) return "";
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

function cleanSection(value: unknown, index: number, templateId: WebsiteTemplateId): WebsiteSection | null {
  if (!isRecord(value) || !isSectionType(value.type)) return null;
  const template = websiteTemplates.find((item) => item.id === templateId) ?? websiteTemplates[0];
  const defaults = makeSection(value.type, `${templateId}-${value.type}-${index}`, template);
  const text = (key: string, fallback: string, maxLength: number) => {
    const candidate = value[key];
    return typeof candidate === "string" ? candidate.trim().slice(0, maxLength) : fallback;
  };
  const color = (key: string, fallback: string) => {
    const candidate = value[key];
    return typeof candidate === "string" && /^#[\da-f]{6}$/i.test(candidate) ? candidate : fallback;
  };
  const items = Array.isArray(value.items)
    ? value.items.filter((item): item is string => typeof item === "string").slice(0, 12).map((item) => item.trim().slice(0, 240))
    : defaults.items;

  return {
    id: typeof value.id === "string" && /^[\w-]{1,80}$/.test(value.id) ? value.id : defaults.id,
    type: value.type,
    visible: typeof value.visible === "boolean" ? value.visible : defaults.visible,
    heading: text("heading", defaults.heading, 120),
    body: text("body", defaults.body, 1000),
    imageUrl: safeWebsiteImageUrl(value.imageUrl),
    buttonLabel: text("buttonLabel", defaults.buttonLabel, 80),
    buttonHref: safeWebsiteHref(value.buttonHref ?? defaults.buttonHref),
    backgroundColor: color("backgroundColor", defaults.backgroundColor),
    textColor: color("textColor", defaults.textColor),
    alignment: value.alignment === "left" || value.alignment === "right" || value.alignment === "center"
      ? value.alignment
      : defaults.alignment,
    spacing: value.spacing === "compact" || value.spacing === "spacious" || value.spacing === "standard"
      ? value.spacing
      : defaults.spacing,
    items,
  };
}

export function parseWebsiteConfig(value: unknown): WebsiteConfig {
  if (!isRecord(value)) return defaultWebsiteConfig;

  const templateId = isTemplateId(value.templateId) ? value.templateId : "modern-deriv";
  const base = createTemplateConfig(templateId);
  const legacy = !Array.isArray(value.sections);
  const rawSections = legacy ? base.sections : value.sections;
  const sections = (Array.isArray(rawSections) ? rawSections : [])
    .slice(0, 30)
    .map((section, index) => cleanSection(section, index, templateId))
    .filter((section): section is WebsiteSection => section !== null);
  const uniqueSections = sections.filter((section, index, all) =>
    all.findIndex((other) => other.id === section.id) === index
  );
  const brandName = typeof value.brandName === "string" ? value.brandName.trim().slice(0, 60) : base.brandName;
  const headline = typeof value.headline === "string" ? value.headline.trim().slice(0, 120) : base.headline;
  const description = typeof value.description === "string" ? value.description.trim().slice(0, 500) : base.description;
  const primaryColor = typeof value.primaryColor === "string" && /^#[\da-f]{6}$/i.test(value.primaryColor)
    ? value.primaryColor
    : base.primaryColor;
  const selectedDerivSymbol = value.selectedDerivSymbol === "R_25" || value.selectedDerivSymbol === "R_50" || value.selectedDerivSymbol === "R_100"
    ? value.selectedDerivSymbol
    : "R_100";

  if (legacy) {
    const hero = uniqueSections.find((section) => section.type === "hero");
    const header = uniqueSections.find((section) => section.type === "header");
    if (hero) {
      hero.heading = headline;
      hero.body = description;
    }
    if (header) header.heading = brandName;
  }

  return {
    templateId,
    brandName,
    headline,
    description,
    primaryColor,
    selectedDerivSymbol,
    sections: uniqueSections.length ? uniqueSections : legacy ? base.sections : [],
  };
}

export function validateWebsiteConfig(value: unknown): WebsiteConfig | null {
  if (!isRecord(value) || !isTemplateId(value.templateId)) return null;
  if (
    typeof value.brandName !== "string" || value.brandName.trim().length < 2 || value.brandName.length > 60 ||
    typeof value.headline !== "string" || value.headline.trim().length < 2 || value.headline.length > 120 ||
    typeof value.description !== "string" || value.description.length > 500 ||
    typeof value.primaryColor !== "string" || !/^#[\da-f]{6}$/i.test(value.primaryColor) ||
    (value.selectedDerivSymbol !== "R_25" && value.selectedDerivSymbol !== "R_50" && value.selectedDerivSymbol !== "R_100") ||
    !Array.isArray(value.sections) || value.sections.length > 30
  ) return null;

  const ids = new Set<string>();
  for (const item of value.sections) {
    if (
      !isRecord(item) || !isSectionType(item.type) ||
      typeof item.id !== "string" || !/^[\w-]{1,80}$/.test(item.id) || ids.has(item.id) ||
      typeof item.visible !== "boolean" ||
      typeof item.heading !== "string" || item.heading.length > 120 ||
      typeof item.body !== "string" || item.body.length > 1000 ||
      typeof item.imageUrl !== "string" || (item.imageUrl && !safeWebsiteImageUrl(item.imageUrl)) ||
      typeof item.buttonLabel !== "string" || item.buttonLabel.length > 80 ||
      typeof item.buttonHref !== "string" || (item.buttonHref && !safeWebsiteHref(item.buttonHref)) ||
      typeof item.backgroundColor !== "string" || !/^#[\da-f]{6}$/i.test(item.backgroundColor) ||
      typeof item.textColor !== "string" || !/^#[\da-f]{6}$/i.test(item.textColor) ||
      (item.alignment !== "left" && item.alignment !== "center" && item.alignment !== "right") ||
      (item.spacing !== "compact" && item.spacing !== "standard" && item.spacing !== "spacious") ||
      !Array.isArray(item.items) || item.items.length > 12 ||
      item.items.some((entry) => typeof entry !== "string" || entry.length > 240)
    ) return null;
    ids.add(item.id);
  }

  return parseWebsiteConfig(value);
}
