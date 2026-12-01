/**
 * Mood Kit facts the landing page and its structured data share.
 *
 * KIT_BUY_URL is the Polar checkout link with the launch discount already applied.
 * KIT_PRICE_USD is what a buyer pays through that link, for the structured data.
 */
export const KIT_BUY_URL = "https://buy.polar.sh/polar_cl_JH81D3Yqkdb3aHHKX45X2u21jOSk5EypVt7AV0taXXZ";
export const KIT_PRICE_USD: string | null = "99";
/**
 * Polar checkout links of the Team and Company plans. While one is empty, its button on the landing is disabled and says
 * "Muy pronto" / "Coming soon".
 */
export const POLAR_TEAM_URL = "https://buy.polar.sh/polar_cl_hGWDb0klgdYeRwrolRmsV2K8v9Y4cZBbEJvee3UHq2Y";
export const POLAR_COMPANY_URL = "https://buy.polar.sh/polar_cl_OofasAJispwQoKZmrqCt4SnxSi5ERh1WQ0hsC2qvKSz";
/** Same for the AI add-on (49.99 USD). While empty the add-on page shows "On sale soon" and no Offer. */
export const POLAR_AI_URL = "https://buy.polar.sh/polar_cl_kF87L691jUXURgF4v12tifdb5AcDSDXFQ1xqc245F6b";
/** The live demo: a full install that resets every day at 04:00 Tijuana time. */
export const KIT_DEMO_URL = "https://demo.mood-ui.com";
export const KIT_SUPPORT_EMAIL = "support@mood-ui.com";

/**
 * The landing's cards, in display order. `size` is how much of a row a card takes from md up: the whole row, 7 of
 * its 12 columns or 5, so each row pairs a large and a small one and the next row swaps them. `slug` is the kit docs page
 * its button opens, `path` a page of this site. `ground` is the pattern behind its picture. The words are under
 * `kit.landing.cards.<id>`.
 *
 * Each card shows the product in `public/kit/features/` (see the README there): `<id>.jpg` in English and `<id>.es.jpg` in
 * Spanish, 1600 by 1000. `englishOnly` cards have one picture for both languages, because what they show prints English.
 */
export type KitGround = "dots" | "grid" | "diagonal" | "zigzag" | "cross" | "hex";
export interface KitCard {
  id: string;
  size: "wide" | "large" | "small";
  ground: KitGround;
  slug?: string;
  path?: string;
  englishOnly?: boolean;
}
export const KIT_CARDS: KitCard[] = [
  { id: "tenancy", size: "wide", ground: "cross", slug: "concepts/multi-tenancy" },
  { id: "signin", size: "wide", ground: "dots", slug: "guides/set-up-sign-in" },
  { id: "payments", size: "large", ground: "zigzag", slug: "packages/billing" },
  { id: "commands", size: "small", ground: "grid", slug: "guides/build-a-module" },
  { id: "agent", size: "wide", ground: "diagonal", slug: "guides/connect-your-coding-agent", englishOnly: true },
  { id: "tours", size: "wide", ground: "hex", slug: "guides/add-a-tour" },
  { id: "domains", size: "small", ground: "dots", slug: "configuration/custom-domains" },
  { id: "admin", size: "large", ground: "grid", slug: "packages/platform" },
  { id: "roles", size: "large", ground: "diagonal", slug: "packages/rbac" },
  { id: "public", size: "small", ground: "cross", slug: "packages/public-page" },
  { id: "branches", size: "small", ground: "grid", slug: "packages/branches" },
  { id: "ai", size: "large", ground: "hex", path: "/kit/add-ons/ai" },
];
/**
 * The cards whose clip is in `public/kit/features/`: `<id>.webm` and `<id>.mp4`, and `<id>.es.webm` and `<id>.es.mp4` unless
 * the card is `englishOnly`. A card listed here plays its clip, muted and looping, once it scrolls near the screen; the
 * others, and everyone who asks for less motion, see the picture.
 */
export const KIT_FEATURE_VIDEOS: readonly string[] = [
  "tenancy",
  "signin",
  "payments",
  "commands",
  "agent",
  "tours",
  "domains",
  "admin",
  "roles",
  "public",
  "branches",
  "ai",
];
/**
 * The plans on the landing, in display order. `price` is what the checkout charges today (Individual: the launch price,
 * `was` the regular one), `url` the Polar link, empty while it does not exist. The words are under `kit.landing.pricing.<id>`.
 */
export interface KitPlan {
  id: "individual" | "team" | "company";
  price: number;
  was?: number;
  url: string;
  featured?: boolean;
}
export const KIT_PLANS: KitPlan[] = [
  { id: "individual", price: 99, was: 149, url: KIT_BUY_URL, featured: true },
  { id: "team", price: 349, url: POLAR_TEAM_URL },
  { id: "company", price: 799, url: POLAR_COMPANY_URL },
];
/** What every plan includes, shown once under the cards: `kit.landing.pricing.includes.<id>`. */
export const KIT_PLAN_INCLUDES = ["payment", "updates", "projects", "repo", "key"] as const;
/** The "and also" list under the cards, in display order: words under `kit.landing.extras.<id>`. */
export const KIT_EXTRA_IDS = [
  "mobile",
  "dashboard",
  "notifications",
  "search",
  "brand",
  "locales",
  "signup",
  "deploy",
  "security",
  "quality",
  "datasets",
  "docs",
] as const;
/** The band of tools under the hero. Names, never translated. */
export const KIT_TECH = ["Laravel 13", "PHP 8.4", "Nuxt 4", "Vue 3", "TypeScript", "PostgreSQL 18", "Redis", "Stripe", "Docker", "Tailwind CSS"] as const;
export const KIT_FAQ_IDS = [
  "template",
  "why",
  "isolation",
  "signin",
  "requirements",
  "agents",
  "demo",
  "license",
  "plans",
  "developers",
  "refunds",
  "support",
] as const;
/** Sections of the terms of sale page, in display order, and the points of the first one. */
export const KIT_TERMS_IDS = [
  "license",
  "price",
  "extra",
  "payment",
  "delivery",
  "refunds",
  "support",
  "changes",
  "seller",
] as const;
/** Sections of the privacy policy page, in display order: words under `kit.privacy.<id>`. */
export const KIT_PRIVACY_IDS = [
  "seller",
  "site",
  "others",
  "storage",
  "purchase",
  "repository",
  "license",
  "support",
  "demo",
  "sharing",
  "retention",
  "rights",
  "changes",
] as const;
/** Privacy policies the page links to. */
export const KIT_PRIVACY_LINKS = {
  polar: "https://polar.sh/legal/privacy",
  github: "https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement",
  google: "https://policies.google.com/privacy",
} as const;
export const KIT_TERMS_POINT_IDS = [
  "payment",
  "products",
  "developers",
  "redistribution",
  "updates",
] as const;

/**
 * Mood Kit AI, the paid add-on. KIT_AI_BUY_URL is null until POLAR_AI_URL is filled
 * with the published Polar product: the page then shows "On sale soon" and no Offer in its structured data.
 */
export const KIT_AI_PATH = "/kit/add-ons/ai";
export const KIT_AI_PRICE_USD = "49.99";
export const KIT_AI_BUY_URL: string | null = POLAR_AI_URL || null;
export const KIT_AI_WHAT_IDS = ["answers", "visual", "actions", "memory", "providers", "credits", "admin"] as const;
export const KIT_AI_STEP_IDS = ["buy", "access", "install", "key"] as const;
export const KIT_AI_FAQ_IDS = ["kit", "data", "cost", "keys", "isolation", "update", "remove", "refunds"] as const;

/**
 * Launch switch. While true, the home hero announces Mood Kit with a pill above
 * the headline and two quiet links (docs, landing). Set it to false to hide both.
 */
export const KIT_LAUNCH_ANNOUNCEMENT = true;
