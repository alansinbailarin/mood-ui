import { afterEach, describe, expect, it } from "vitest";
import { buildMorphKeyframes, DIALOG_PRESET, MENU_PRESET, runMorph } from "../../src/utils/morph/morphEngine";

/**
 * Leaving its control, the piece goes from round to the panel's corners a
 * little at a time, and the control's face dissolves instead of vanishing.
 */

const SIZE = { width: 360, height: 220 };

/** The value of a property at `at`, straight between the keyframes that carry it, as the browser blends it. */
function blend(keyframes: Keyframe[], read: (frame: Keyframe) => number[] | null, at: number): number[] {
  const list = keyframes.map((frame) => ({ at: frame.offset!, values: read(frame) })).filter((point) => point.values);
  const next = Math.max(1, list.findIndex((point) => point.at >= at));
  const a = list[next - 1]!;
  const b = list[next]!;
  const t = (at - a.at) / (b.at - a.at);
  return a.values!.map((value, i) => value + (b.values![i]! - value) * t);
}

const radius = (frame: Keyframe) => {
  if (typeof frame.borderRadius !== "string") return null;
  const parts = frame.borderRadius.split("/").map((part) => Number.parseFloat(part));
  return [parts[0]!, parts[1] ?? parts[0]!];
};
const scale = (frame: Keyframe) => {
  const found = /scale\((-?[\d.]+),\s*(-?[\d.]+)\)/.exec((frame.transform as string | undefined) ?? "");
  return found ? [Number(found[1]), Number(found[2])] : null;
};

/** How round each sixtieth of the flight looks: 1 is a capsule, 0 square corners. */
function roundness(keyframes: Keyframe[], frames = 32): number[] {
  return Array.from({ length: frames + 1 }, (_, i) => {
    const [rx, ry] = blend(keyframes, radius, i / frames) as [number, number];
    const [sx, sy] = blend(keyframes, scale, i / frames) as [number, number];
    // The browser shrinks radii that do not fit the box, then the box is scaled.
    const clamp = Math.min(1, SIZE.width / (2 * rx || 1), SIZE.height / (2 * ry || 1));
    const seen = Math.min(rx * clamp * sx, ry * clamp * sy);
    return seen / (Math.min(SIZE.width * sx, SIZE.height * sy) / 2);
  });
}

describe.each([
  ["menu", MENU_PRESET],
  ["dialog", DIALOG_PRESET],
])("%s opening", (_name, preset) => {
  const open = () => buildMorphKeyframes("open", 0.25, 0.18, {
    preset,
    travel: { x: 400, y: 300 },
    settleRadius: "14px",
    size: SIZE,
    corner: { trigger: 6, panel: 14 },
  });

  it("changes its corners a little at a time, never in a snap", () => {
    const seen = roundness(open());
    const worst = Math.max(...seen.slice(1).map((now, i) => Math.abs(now - seen[i]!)));
    expect(worst).toBeLessThan(0.12);
  });

  it("starts with the control's corners, is a capsule mid flight and lands with the panel's", () => {
    const seen = roundness(open(), 100);
    expect(seen[0]).toBeCloseTo(6 / ((SIZE.height * 0.18) / 2), 2);
    expect(seen[34]).toBeCloseTo(1, 2);
    expect(seen[100]).toBeCloseTo(14 / (SIZE.height / 2), 2);
    expect(open().at(-1)!.borderRadius).toBe("14px");
  });

  it("only gets squarer once it has been a capsule", () => {
    const after = roundness(open(), 100).slice(34);
    after.slice(1).forEach((now, i) => expect(now).toBeLessThanOrEqual(after[i]! + 0.001));
  });
});

describe("the face of the control", () => {
  interface Flight {
    element: Element;
    keyframes: Keyframe[];
    onfinish: (() => void) | null;
    oncancel: (() => void) | null;
  }
  let flights: Flight[] = [];

  function setup(attrs = "") {
    flights = [];
    Element.prototype.animate = function (this: Element, keyframes: Keyframe[]) {
      const flight: Flight = { element: this, keyframes, onfinish: null, oncancel: null };
      flights.push(flight);
      return Object.assign(flight, { cancel: () => flight.oncancel?.() }) as unknown as Animation;
    } as unknown as Element["animate"];
    document.body.innerHTML = `<button type="button" ${attrs}>Editar</button><div id="panel"><p>Contenido</p></div>`;
    return { trigger: document.querySelector("button")!, panel: document.getElementById("panel")! };
  }
  const ghost = () => document.querySelector<HTMLElement>("#panel > .modo-morph-ghost");

  afterEach(() => {
    delete (Element.prototype as { animate?: unknown }).animate;
    document.body.innerHTML = "";
  });

  it("goes out with the piece and dissolves on the way", () => {
    const { trigger, panel } = setup();

    runMorph({ panel, trigger, direction: "open", onFinish: () => {} });

    expect(ghost()?.textContent).toBe("Editar");
    expect(ghost()?.getAttribute("aria-hidden")).toBe("true");
    const dissolve = flights.find((flight) => flight.element.classList.contains("modo-morph-ghost__inner"))!;
    expect(dissolve.keyframes[0]!.opacity).toBe(1);
    expect(dissolve.keyframes.at(-1)!.opacity).toBe(0);
    flights[0]!.onfinish!();
    expect(ghost()).toBeNull();
  });

  it("is gone too when the flight is dropped half way", () => {
    const { trigger, panel } = setup();
    runMorph({ panel, trigger, direction: "open", onFinish: () => {} });

    flights[0]!.oncancel!();

    expect(ghost()).toBeNull();
  });

  it("never piles up, and a point on the page has none", () => {
    const { trigger, panel } = setup();
    runMorph({ panel, trigger, direction: "open", onFinish: () => {} });
    runMorph({ panel, trigger, direction: "open", onFinish: () => {} });
    expect(panel.querySelectorAll(".modo-morph-ghost")).toHaveLength(1);

    const point = setup("data-modo-context-anchor");
    runMorph({ panel: point.panel, trigger: point.trigger, direction: "open", onFinish: () => {} });
    expect(ghost()).toBeNull();
  });
});
