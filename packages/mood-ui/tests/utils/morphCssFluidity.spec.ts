import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * A CSS animation eases each stretch between two keyframes by itself: curves
 * that end flat halt the piece mid-flight. They have to meet at speed.
 */

const css = (file: string) => readFileSync(resolve(__dirname, "../../src/components/feedback", file), "utf8");

interface Stop {
  at: number;
  travel: number;
  easing?: [number, number, number, number];
}

/** The stops of a keyframes block that move the piece, with each one's curve (`fallback`: the shorthand's). */
function stops(source: string, name: string, fallback?: Stop["easing"]): Stop[] {
  const start = source.indexOf(`@keyframes ${name} {`);
  expect(start, name).toBeGreaterThan(-1);
  const block = source.slice(start, source.indexOf("\n}", start));
  return [...block.matchAll(/(\d+)% \{([^}]*)\}/g)].map(([, at, body]) => {
    const travel = /translate[XY]\((-?[\d.]+)(?:px)?\)/.exec(body!);
    const curve = /cubic-bezier\(([^)]+)\)/.exec(body!);
    return {
      at: Number(at) / 100,
      travel: travel ? Number(travel[1]) : 0,
      easing: curve ? (curve[1]!.split(",").map(Number) as Stop["easing"]) : fallback,
    };
  });
}

function bezier([x1, y1, x2, y2]: NonNullable<Stop["easing"]>, t: number): number {
  const along = (a: number, b: number, u: number) => 3 * a * u * (1 - u) ** 2 + 3 * b * u ** 2 * (1 - u) + u ** 3;
  let low = 0;
  let high = 1;
  for (let i = 0; i < 40; i++) {
    const mid = (low + high) / 2;
    if (along(x1, x2, mid) < t) low = mid;
    else high = mid;
  }
  return along(y1, y2, low);
}

function travelAt(list: Stop[], at: number): number {
  const next = Math.max(1, list.findIndex((stop) => stop.at >= at));
  const a = list[next - 1]!;
  const b = list[next]!;
  const t = (at - a.at) / (b.at - a.at);
  return a.travel + (b.travel - a.travel) * (a.easing ? bezier(a.easing, t) : t);
}

/**
 * How deep the travel's worst halt is between `from` and `to`: the speed there
 * against what it had just before and picks up right after. 1 is no halt.
 */
function halt(list: Stop[], from: number, to: number): number {
  const speed = Array.from({ length: 99 }, (_, i) => Math.abs(travelAt(list, i / 100 + 0.01) - travelAt(list, i / 100)));
  let worst = 1;
  for (let i = Math.round(from * 100); i <= Math.round(to * 100); i++) {
    const around = Math.min(Math.max(...speed.slice(Math.max(0, i - 20), i)), Math.max(...speed.slice(i + 1, i + 21)));
    worst = Math.min(worst, speed[i]! / around);
  }
  return Number(worst.toFixed(2));
}

const SIDES = ["top", "bottom", "left", "right"];

describe("MorphTooltip", () => {
  const source = css("morph-tooltip/morph-tooltip.css");

  it.each(SIDES)("flies out to the %s side without halting", (side) => {
    // Under way from the start until it nears its place (68%).
    expect(halt(stops(source, `modo-morph-tooltip-in-${side}`), 0.12, 0.45)).toBeGreaterThan(0.7);
  });

  it.each(SIDES)("flies back from the %s side without halting", (side) => {
    expect(halt(stops(source, `modo-morph-tooltip-out-${side}`), 0.3, 0.68)).toBeGreaterThan(0.7);
  });
});

describe("LiquidToast", () => {
  const source = css("liquid-toast/liquid-toast.css");

  it("grows its panel out of the pill without halting", () => {
    expect(halt(stops(source, "modo-liquid-toast-panel-in"), 0.1, 0.4)).toBeGreaterThan(0.7);
  });

  it("takes its panel back without halting", () => {
    expect(halt(stops(source, "modo-liquid-toast-panel-out", [0.4, 0.1, 0.6, 1]), 0.4, 0.8)).toBeGreaterThan(0.7);
  });
});

describe("LiquidToast corners", () => {
  // 9999px looks round while it eases down to the panel's radius, then snaps square at the end: the seed has to be a real capsule's.
  it("never grows its panel from a radius the box cannot show", () => {
    const source = css("liquid-toast/liquid-toast.css");
    const component = css("liquid-toast/LiquidToast.vue");
    expect(source).not.toContain("var(--modo-liquid-toast-seed-radius, 9999px)");
    expect(component).toContain("'--modo-liquid-toast-seed-radius': SEED_RADIUS[");
    expect(component).toMatch(/const SEED_RADIUS[^\n]*medium: '2rem', large: '2rem', full: '2rem'/);
  });
});

describe("MorphTooltip arrow", () => {
  // The published panel lets the page through, so the half of the arrow over it was a second, lighter shade: the arrow looked laid on top
  // of the box. With an arrow the panel is solid, and the arrow is cut along the panel's outline (see tooltipArrowClip).
  it("sits on a solid panel, not a translucent one", () => {
    const source = css("morph-tooltip/morph-tooltip.css");
    const rule = /\[data-modo-color="default"\]:has\(> \.modo-morph-tooltip__arrow\) \{([^}]*)\}/.exec(source);

    expect(rule, "a rule for the default panel when it has an arrow").not.toBeNull();
    expect(rule![1]).toContain("background: var(--foreground)");
    expect(rule![1]).toContain("backdrop-filter: none");
  });
});
