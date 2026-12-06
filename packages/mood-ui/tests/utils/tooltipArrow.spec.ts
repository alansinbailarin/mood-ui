import { describe, it, expect } from "vitest";
import {
  TOOLTIP_ARROW_SIZE,
  tooltipArrowCross,
  tooltipArrowInset,
  tooltipArrowSink,
  tooltipArrowClip,
} from "../../src/utils/tooltipArrow";

describe("tooltipArrowInset", () => {
  it("grows with the panel's corner radius", () => {
    expect(tooltipArrowInset("none", 200)).toBeLessThan(
      tooltipArrowInset("large", 200),
    );
  });

  it("always leaves room for the arrow's rotated width", () => {
    // Half of 8 * √2 ≈ 5.66. Anything less and a side corner of the diamond
    // shows past the panel edge.
    expect(tooltipArrowInset("none", 200)).toBeGreaterThanOrEqual(
      (TOOLTIP_ARROW_SIZE * Math.SQRT2) / 2,
    );
  });

  it("forces the centred fallback for a pill-shaped panel", () => {
    const panelW = 120;
    const inset = tooltipArrowInset("full", panelW);
    expect(tooltipArrowCross(10, panelW, inset)).toBe(panelW / 2);
  });
});

describe("tooltipArrowCross", () => {
  it("points at the trigger when the panel has room", () => {
    expect(tooltipArrowCross(90, 200, 12)).toBe(90);
  });

  it("keeps clear of both corners", () => {
    expect(tooltipArrowCross(2, 200, 12)).toBe(12);
    expect(tooltipArrowCross(198, 200, 12)).toBe(188);
  });

  it("centres the arrow on a panel too small to clear both corners", () => {
    // The old clamp inverted here — Math.min(Math.max(x, 12), 20 - 12) pinned
    // the arrow to 8px regardless of the trigger, i.e. past the wrong corner.
    expect(tooltipArrowCross(18, 20, 12)).toBe(10);
    expect(tooltipArrowCross(0, 20, 12)).toBe(10);
  });

  it("never returns a centre that puts the arrow outside the panel", () => {
    const half = TOOLTIP_ARROW_SIZE / 2;
    for (const panelSize of [12, 20, 24, 31, 48, 120]) {
      for (const centre of [-50, 0, 5, panelSize / 2, panelSize, panelSize + 50]) {
        const cross = tooltipArrowCross(
          centre,
          panelSize,
          tooltipArrowInset("medium", panelSize),
        );
        expect(cross - half).toBeGreaterThanOrEqual(0);
        expect(cross + half).toBeLessThanOrEqual(panelSize);
      }
    }
  });
});

describe("tooltipArrowSink", () => {
  const half = (TOOLTIP_ARROW_SIZE * Math.SQRT2) / 2;
  /** How far inside the straight line of the edge the rounded outline runs at `x`. */
  const curve = (x: number, edge: number, radius: number) => {
    const into = radius - Math.min(x, edge - x);
    return into > 0 ? radius - Math.sqrt(radius ** 2 - into ** 2) : 0;
  };

  it("leaves the arrow on a straight stretch of edge where it was", () => {
    expect(tooltipArrowSink(60, 120, 8)).toBe(0);
  });

  it("pushes it in until the ends of its base are on the outline, however small the pill", () => {
    for (const edge of [22, 26, 30, 44]) {
      const radius = edge / 2;
      const sink = tooltipArrowSink(edge / 2, edge, radius);
      expect(sink, `edge ${edge}`).toBeGreaterThan(0);
      // The side corners of the diamond are no longer past the panel.
      expect(sink + 0.001).toBeGreaterThanOrEqual(curve(edge / 2 + half, edge, radius));
    }
  });

  it("never sinks it so far that no tip shows", () => {
    expect(tooltipArrowSink(5, 12, 60)).toBeLessThanOrEqual(half - 2);
  });
});

describe("tooltipArrowClip", () => {
  const half = (TOOLTIP_ARROW_SIZE * Math.SQRT2) / 2;
  const curve = (x: number, edge: number, radius: number) => {
    const into = radius - Math.max(0, Math.min(x, edge - x));
    return into > 0 ? radius - Math.sqrt(Math.max(0, radius ** 2 - into ** 2)) : 0;
  };
  /** The polygon back on screen: `along` the edge from the arrow's centre, `out` past the straight edge. */
  const onScreen = (clip: string, side: "top" | "bottom" | "left" | "right", sink: number) =>
    clip.slice("polygon(".length, -1).split(", ").map((point) => {
      const [x, y] = point.split(" ").map((part) => ((Number.parseFloat(part) - 50) / 100) * TOOLTIP_ARROW_SIZE) as [number, number];
      const dx = (x - y) / Math.SQRT2;
      const dy = (x + y) / Math.SQRT2;
      const away = side === "top" ? dy : side === "bottom" ? -dy : side === "left" ? dx : -dx;
      return { along: side === "top" || side === "bottom" ? dx : dy, out: away - sink };
    });

  it.each(["top", "bottom", "left", "right"] as const)("paints no more than a pixel inside the panel's outline (%s)", (side) => {
    for (const [edge, radius] of [[22, 11], [30, 15], [120, 8], [120, 60]] as const) {
      const cross = edge / 2;
      const sink = tooltipArrowSink(cross, edge, radius);
      const points = onScreen(tooltipArrowClip(side, cross, edge, radius, sink), side, sink);
      for (const point of points) {
        expect(point.out, `edge ${edge} along ${point.along.toFixed(1)}`).toBeGreaterThanOrEqual(-curve(cross + point.along, edge, radius) - 1.1);
        expect(Math.abs(point.along)).toBeLessThanOrEqual(half + 0.1);
      }
      // The tip is still there.
      expect(Math.max(...points.map((point) => point.out))).toBeCloseTo(half - sink, 0);
    }
  });
});
