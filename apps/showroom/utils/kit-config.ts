/**
 * Mood Kit facts the landing page and its structured data share.
 *
 * KIT_BUY_URL is the Polar checkout link with the launch discount already applied.
 * KIT_PRICE_USD is what a buyer pays through that link, for the structured data.
 */
export const KIT_BUY_URL = "https://buy.polar.sh/polar_cl_JH81D3Yqkdb3aHHKX45X2u21jOSk5EypVt7AV0taXXZ";
export const KIT_PRICE_USD: string | null = "99";
/** The live demo: a full install that resets every day at 04:00 Tijuana time. */
export const KIT_DEMO_URL = "https://demo.mood-ui.com";
export const KIT_SUPPORT_EMAIL = "support@mood-ui.com";

/**
 * The landing's picture cards, in display order. `size` is how much of a row a card takes from md up: the whole row, 7 of
 * its 12 columns or 5, so each row pairs a large and a small one and the next row swaps them. `slug` is the kit docs page
 * its button opens, `path` a page of this site. The words are under `kit.landing.cards.<id>`.
 */
export interface KitCard {
  id: string;
  size: "wide" | "large" | "small";
  width: number;
  height: number;
  slug?: string;
  path?: string;
}
export const KIT_CARDS: KitCard[] = [
  { id: "commands", size: "wide", width: 2400, height: 940, slug: "guides/build-a-module" },
  { id: "payments", size: "large", width: 1520, height: 1040, slug: "packages/billing" },
  { id: "roles", size: "small", width: 1120, height: 1040, slug: "packages/rbac" },
  { id: "branches", size: "small", width: 1120, height: 1040, slug: "packages/branches" },
  { id: "public", size: "large", width: 1520, height: 1040, slug: "packages/public-page" },
  { id: "ai", size: "large", width: 1520, height: 1040, path: "/kit/add-ons/ai" },
  { id: "tenancy", size: "small", width: 1120, height: 1040, slug: "concepts/multi-tenancy" },
  { id: "admin", size: "small", width: 1120, height: 1040, slug: "packages/platform" },
  { id: "quality", size: "large", width: 1520, height: 1040, slug: "packages/tenancy" },
];
/** The "and also" list under the cards, in display order: words under `kit.landing.extras.<id>`. */
export const KIT_EXTRA_IDS = [
  "signup",
  "onboarding",
  "domains",
  "notifications",
  "search",
  "dashboard",
  "history",
  "files",
  "maps",
  "audit",
  "profile",
  "datasets",
  "deploy",
  "security",
  "design",
  "docs",
] as const;
/** The band of tools under the hero. Names, never translated. */
export const KIT_TECH = ["Laravel 13", "PHP 8.4", "Nuxt 4", "Vue 3", "TypeScript", "PostgreSQL 18", "Redis", "Stripe", "Docker", "Tailwind CSS"] as const;
export const KIT_FAQ_IDS = [
  "template",
  "why",
  "isolation",
  "requirements",
  "agents",
  "demo",
  "license",
  "refunds",
  "support",
] as const;
/** Sections of the terms of sale page, in display order, and the points of the first one. */
export const KIT_TERMS_IDS = [
  "license",
  "price",
  "payment",
  "delivery",
  "refunds",
  "support",
  "changes",
  "seller",
] as const;
export const KIT_TERMS_POINT_IDS = [
  "payment",
  "products",
  "developers",
  "redistribution",
  "updates",
] as const;
