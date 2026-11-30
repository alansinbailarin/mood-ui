import { describe, expect, it } from "vitest";
import { holeAround, radiusOf, ringPath, spotlightPath } from "../../../../src/components/feedback/tour/tourShape";

const screen = { width: 1000, height: 800 };

describe("radiusOf", () => {
  it("follows mood-ui's corners, medium when there is none", () => {
    expect([radiusOf("none"), radiusOf("small"), radiusOf("medium"), radiusOf("large"), radiusOf("full"), radiusOf(undefined)]).toEqual([0, 4, 6, 12, 16, 6]);
  });
});

describe("holeAround", () => {
  it("pads the target by 8 pixels and keeps the corners", () => {
    expect(holeAround({ left: 100, top: 50, width: 200, height: 40 }, 6, screen)).toEqual({ x: 92, y: 42, width: 216, height: 56, radius: 6 });
  });

  it("stays inside the screen, and never rounds more than half its height", () => {
    expect(holeAround({ left: 2, top: 790, width: 10, height: 20 }, 16, screen)).toEqual({ x: 0, y: 782, width: 20, height: 18, radius: 9 });
  });
});

describe("holeAround with a card over the target", () => {
  const wide = { left: 100, top: 100, width: 800, height: 600 };

  it("leaves a card that does not reach the target alone", () => {
    expect(holeAround(wide, 6, screen, { left: 950, top: 500 })).toEqual(holeAround(wide, 6, screen));
    expect(holeAround(wide, 6, screen, { left: 500, top: 710 })).toEqual(holeAround(wide, 6, screen));
  });

  it("takes only the corner the card holds: a step, the rest of the width stays lit", () => {
    expect(holeAround(wide, 6, screen, { left: 700, top: 500 })).toEqual({ x: 92, y: 92, width: 816, height: 616, radius: 6, notch: { x: 700, y: 500 } });
  });

  it("trims the height when the card spans the target's whole width, the width when it spans its whole height", () => {
    expect(holeAround(wide, 6, screen, { left: 0, top: 500 })).toEqual({ x: 92, y: 92, width: 816, height: 408, radius: 6 });
    expect(holeAround(wide, 6, screen, { left: 700, top: 0 })).toEqual({ x: 92, y: 92, width: 608, height: 616, radius: 6 });
  });
});

describe("the cut's outline with a step", () => {
  const hole = { x: 10, y: 20, width: 200, height: 100, radius: 5, notch: { x: 150, y: 80 } };

  it("is an L: rounded outer corners, the inner corner turning the other way", () => {
    expect(spotlightPath(screen, hole)).toBe(
      "M0 0H1000V800H0ZM15 20H205A5 5 0 0 1 210 25V75A5 5 0 0 1 205 80H155A5 5 0 0 0 150 85V115A5 5 0 0 1 145 120H15A5 5 0 0 1 10 115V25A5 5 0 0 1 15 20Z",
    );
  });

  it("gives the ring the same L, one pixel inside, with no cut no ring", () => {
    expect(ringPath(hole, 1)).toBe("M15 21H205A4 4 0 0 1 209 25V75A4 4 0 0 1 205 79H153A4 4 0 0 0 149 83V115A4 4 0 0 1 145 119H15A4 4 0 0 1 11 115V25A4 4 0 0 1 15 21Z");
    expect(ringPath(null, 1)).toBeNull();
  });
});

describe("spotlightPath", () => {
  it("shades the whole screen with no hole", () => {
    expect(spotlightPath(screen, null)).toBe("M0 0H1000V800H0Z");
  });

  it("cuts a rounded hole, drawn after the screen, for an even-odd fill", () => {
    expect(spotlightPath(screen, { x: 10, y: 20, width: 100, height: 50, radius: 5 })).toBe(
      "M0 0H1000V800H0ZM15 20H105A5 5 0 0 1 110 25V65A5 5 0 0 1 105 70H15A5 5 0 0 1 10 65V25A5 5 0 0 1 15 20Z",
    );
  });
});
