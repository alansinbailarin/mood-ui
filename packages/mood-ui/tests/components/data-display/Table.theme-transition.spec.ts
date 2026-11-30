import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// The scoped styles are not processed by jsdom, so guard the stylesheet
// source itself: the cell surface must never carry an always-on
// `background-color` transition, or every theme switch animates the body
// from the previous mode's surface (white flash when going dark).
const source = readFileSync(
  resolve(__dirname, "../../../src/components/data-display/table/Table.vue"),
  "utf8",
);

describe("Table cell surface transition", () => {
  it("only transitions the cell background while the table is hovered", () => {
    const rules = [
      ...source.matchAll(/([^{}]*tr\.modo-table-data-row\s*>\s*td)\s*\{([^}]*)\}/g),
    ].filter(([, , body]) => /transition\s*:/.test(body ?? ""));

    expect(rules.length).toBeGreaterThan(0);
    for (const [, selector] of rules) {
      expect(selector).toContain(".modo-table-hover:hover");
    }
  });
});
