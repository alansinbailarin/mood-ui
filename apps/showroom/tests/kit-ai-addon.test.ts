import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { KIT_AI_BUY_URL, KIT_AI_FAQ_IDS, KIT_AI_PATH, KIT_AI_PRICE_USD, KIT_AI_STEP_IDS, KIT_AI_WHAT_IDS } from "../utils/kit-config";

const locale = (code: string) => JSON.parse(readFileSync(resolve(__dirname, `../i18n/locales/${code}/kit.json`), "utf8"));
const FORBIDDEN = /[–—]|[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (value && typeof value === "object") return Object.values(value).flatMap(strings);
  return [];
}

describe("the add-on page", () => {
  it("lives at /kit/add-ons/ai and shows the 49.99 USD price", () => {
    expect(KIT_AI_PATH).toBe("/kit/add-ons/ai");
    expect(KIT_AI_PRICE_USD).toBe("49.99");
  });

  it("has no buy link until the product exists, and then only a Polar link", () => {
    if (KIT_AI_BUY_URL !== null) expect(KIT_AI_BUY_URL).toMatch(/^https:\/\/buy\.polar\.sh\//);
  });

  it.each(["en", "es"])("has every key in %s", (code) => {
    const kit = locale(code).kit;
    const ai = kit.ai;
    for (const key of [
      "seo", "overline", "breadcrumb", "backToKit", "h1", "lead", "ctaBuy", "ctaSoon", "ctaDocs", "priceNote", "needsKit",
      "whatTitle", "stepsTitle", "installCommand", "privacyTitle", "privacy", "faqTitle", "closing", "closingKit", "closingTerms",
    ]) {
      expect(ai[key], `${code}.kit.ai.${key}`).toBeTruthy();
    }
    expect(ai.seo.title && ai.seo.description).toBeTruthy();
    for (const id of KIT_AI_WHAT_IDS) expect(ai.what[id].title && ai.what[id].text).toBeTruthy();
    for (const id of KIT_AI_STEP_IDS) expect(ai.steps[id].title && ai.steps[id].text).toBeTruthy();
    for (const id of KIT_AI_FAQ_IDS) expect(ai.faq[id].q && ai.faq[id].a).toBeTruthy();
    for (const key of ["title", "text", "cta"]) expect(kit.landing.addOns[key], `${code}.kit.landing.addOns.${key}`).toBeTruthy();
  });

  it.each(["en", "es"])("%s copy has no em or en dash and no emoji", (code) => {
    const kit = locale(code).kit;
    for (const text of [...strings(kit.ai), ...strings(kit.landing.addOns)]) expect(text).not.toMatch(FORBIDDEN);
  });

  it("states the same price and the same minimum kit in both languages", () => {
    for (const code of ["en", "es"]) {
      const ai = locale(code).kit.ai;
      expect(ai.ctaBuy).toContain("49.99 USD");
      expect(ai.priceNote).toContain("0.13.0");
    }
  });

  it("lets the Spanish sitemap list the add-on page but not the English only docs", async () => {
    const source = readFileSync(resolve(__dirname, "../nuxt.config.ts"), "utf8");
    const match = source.match(/exclude: \[(\/\^\\\/es\\\/kit.*\$\/)\]/);
    expect(match, "the sitemap exclude regex").toBeTruthy();
    const regex = new RegExp(match![1]!.slice(1, -1));
    expect(regex.test("/es/kit/getting-started")).toBe(true);
    expect(regex.test("/es/kit/terms")).toBe(false);
    expect(regex.test("/es/kit/add-ons/ai")).toBe(false);
  });
});
