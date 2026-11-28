import { describe, expect, it } from "vitest";
import { defaultLocale, interpolate } from "../../../../src/config/ModoLocale";
import { es } from "../../../../src/config/locales/es";

describe("the tour locale namespace", () => {
  it("has the same six words in English and Spanish", () => {
    expect(Object.keys(defaultLocale.tour).sort()).toEqual(["announce", "back", "done", "next", "progress", "skip"]);
    expect(Object.keys(es.tour).sort()).toEqual(Object.keys(defaultLocale.tour).sort());
  });

  it("keeps the placeholders in both", () => {
    for (const locale of [defaultLocale, es]) {
      expect(interpolate(locale.tour.progress, { current: 2, total: 5 })).toMatch(/2.*5/);
      expect(interpolate(locale.tour.announce, { current: 2, total: 5, title: "Title" })).toMatch(/2.*5.*Title/);
    }
  });
});
