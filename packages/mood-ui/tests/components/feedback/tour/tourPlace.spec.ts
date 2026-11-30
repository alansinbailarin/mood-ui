import { describe, expect, it } from "vitest";
import { placeStep } from "../../../../src/components/feedback/tour/tourPlace";

const base = {
  viewport: { width: 1280, height: 720 },
  card: { width: 352, height: 176 },
  inset: { top: 72, left: 256 },
  chrome: false,
  phone: false,
  scrolled: false,
};
const at = (left: number, top: number, right: number, bottom: number) => ({ left, top, right, bottom });
const wide = (top: number, bottom: number) => at(296, top, 1240, bottom);

describe("placeStep", () => {
  it("goes below a target that has room under it", () => {
    expect(placeStep({ ...base, box: wide(100, 140) })).toEqual({ mode: "below", scroll: 0, cover: null });
  });

  it("goes below a target in the top bar, with no scroll", () => {
    expect(placeStep({ ...base, chrome: true, box: at(900, 16, 1100, 48) })).toEqual({ mode: "below", scroll: 0, cover: null });
  });

  it("goes beside a target that has room to its right, level with its top", () => {
    expect(placeStep({ ...base, box: at(296, 244, 755, 570) })).toEqual({ mode: "right", scroll: 0, at: { top: 244, left: 767 }, cover: null });
  });

  it("scrolls to a target below the fold instead of putting a card beside what nobody can see", () => {
    expect(placeStep({ ...base, box: at(296, 900, 700, 940) })).toEqual({ mode: "below", scroll: 828, cover: null });
    expect(placeStep({ ...base, scrolled: true, box: at(296, 900, 700, 940) }).mode).toBe("pinned");
  });

  it("goes to its left when the right has no room but the content does", () => {
    expect(placeStep({ ...base, box: at(900, 244, 1240, 570) })).toEqual({ mode: "left", scroll: 0, at: { top: 244, left: 536 }, cover: null });
  });

  it("keeps the card inside the screen when the target is low", () => {
    expect(placeStep({ ...base, box: at(296, 600, 700, 700) })).toEqual({ mode: "right", scroll: 0, at: { top: 528, left: 712 }, cover: null });
  });

  it("does not go beside a target that fills the width of the content", () => {
    expect(placeStep({ ...base, scrolled: true, box: wide(244, 570) })).toEqual({ mode: "pinned", scroll: 0, cover: { left: 900, top: 516 } });
  });

  it("goes above a target at the bottom when the card fits between the top bar and it", () => {
    expect(placeStep({ ...base, box: wide(640, 700) })).toEqual({ mode: "above", scroll: 0, cover: null });
  });

  it("does not go above a target in the upper half, where the card would cover the page's head", () => {
    expect(placeStep({ ...base, scrolled: true, box: wide(244, 570) }).mode).toBe("pinned");
  });

  it("scrolls the target's top under the top bar when the card fits neither below, beside nor above", () => {
    expect(placeStep({ ...base, box: wide(236, 560) })).toEqual({ mode: "below", scroll: 164, cover: null });
  });

  it("brings back a target scrolled out of sight above the page", () => {
    expect(placeStep({ ...base, box: wide(-300, -260) })).toEqual({ mode: "below", scroll: -372, cover: null });
  });

  it("pins the card for a target too tall for the screen less the card, scrolling its top under the top bar", () => {
    expect(placeStep({ ...base, box: wide(236, 900) })).toEqual({ mode: "pinned", scroll: 164, cover: { left: 900, top: 516 } });
    expect(placeStep({ ...base, scrolled: true, box: wide(72, 900) })).toEqual({ mode: "pinned", scroll: 0, cover: { left: 900, top: 516 } });
  });

  it("cuts only what the pinned card covers: a target to the left of the card is cut whole", () => {
    expect(placeStep({ ...base, scrolled: true, box: at(296, 236, 900, 900) }).cover).toBeNull();
    expect(placeStep({ ...base, scrolled: true, box: at(296, 236, 1240, 900) }).cover).toEqual({ left: 900, top: 516 });
  });

  it("always pins on a phone, and scrolls a target hidden by the card up into view", () => {
    const phone = { ...base, phone: true, viewport: { width: 375, height: 720 }, card: { width: 343, height: 176 } };
    const target = (top: number, bottom: number) => at(16, top, 359, bottom);
    expect(placeStep({ ...phone, box: target(100, 140) })).toEqual({ mode: "pinned", scroll: 0, cover: { left: 0, top: 516 } });
    expect(placeStep({ ...phone, box: target(560, 600) }).scroll).toBe(84);
    expect(placeStep({ ...phone, box: target(50, 90) }).scroll).toBe(-22);
    expect(placeStep({ ...phone, chrome: true, box: target(16, 48) }).scroll).toBe(0);
  });
});
