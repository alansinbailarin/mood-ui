import { describe, expect, it } from "vitest";
import {
  buildGhostReturnKeyframes,
  buildMorphKeyframes,
  DIALOG_PRESET,
  MENU_PRESET,
} from "../../src/utils/morph/morphEngine";

/**
 * A morph is one movement. Easing each stretch between two stops on its own
 * brings the piece to a halt at every stop; one curve through all of them does
 * not.
 */

const TRAVEL = { x: 400, y: 300 };

interface Pose {
  at: number;
  x: number;
  sx: number;
  sy: number;
  easing?: string;
}

/** A `cubic-bezier()` the way CSS runs it: the output for a share of the time. */
function ease(easing: string | undefined, t: number): number {
  const found = /cubic-bezier\(([^)]+)\)/.exec(easing ?? "");
  if (!found) return t;
  const [x1, y1, x2, y2] = found[1]!.split(",").map(Number) as [number, number, number, number];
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

function poses(keyframes: Keyframe[]): Pose[] {
  return keyframes
    .filter((frame) => typeof frame.transform === "string")
    .map((frame) => {
      const transform = frame.transform as string;
      const move = /translate\((-?[\d.]+)px/.exec(transform);
      const [, sx, sy] = /scale\((-?[\d.]+),\s*(-?[\d.]+)\)/.exec(transform)!;
      return { at: frame.offset!, x: move ? Number(move[1]) : 0, sx: Number(sx), sy: Number(sy), easing: frame.easing as string | undefined };
    });
}

/** What the keyframes show at `at`, the way the browser reads them: each stretch with the easing of its first keyframe. */
function poseAt(list: Pose[], at: number): Pose {
  const next = list.findIndex((pose) => pose.at >= at);
  const b = list[Math.max(next, 1)]!;
  const a = list[Math.max(next, 1) - 1]!;
  const t = ease(a.easing, (at - a.at) / (b.at - a.at));
  return { at, x: a.x + (b.x - a.x) * t, sx: a.sx + (b.sx - a.sx) * t, sy: a.sy + (b.sy - a.sy) * t };
}

/** Speed of the travel per sixtieth of a second, in a 500 ms flight. */
const speeds = (list: Pose[], read: (pose: Pose) => number) =>
  Array.from({ length: 30 }, (_, i) => (read(poseAt(list, (i + 1) / 30)) - read(poseAt(list, i / 30))));

const jolt = (v: number[]) => {
  const peak = Math.max(...v.map(Math.abs));
  return Math.max(...v.slice(1).map((now, i) => Math.abs(now - v[i]!))) / peak;
};

describe.each([
  ["menu", MENU_PRESET],
  ["dialog", DIALOG_PRESET],
])("%s morph", (_name, preset) => {
  const open = () => buildMorphKeyframes("open", 0.2, 0.15, { preset, travel: TRAVEL });
  const close = () => buildMorphKeyframes("close", 0.2, 0.15, { preset, travel: TRAVEL });

  it("does not halt on the way out", () => {
    const v = speeds(poses(open()), (pose) => pose.x);
    const peak = Math.max(...v.map(Math.abs));
    // From a fifth to a half of the flight it is under way, never all but stopped.
    for (let i = 6; i < 15; i++) expect(Math.abs(v[i]!), `frame ${i}`).toBeGreaterThan(peak * 0.4);
  });

  it("changes speed gently, both ways", () => {
    expect(jolt(speeds(poses(open()), (pose) => pose.x))).toBeLessThan(0.45);
    expect(jolt(speeds(poses(close()), (pose) => pose.x))).toBeLessThan(0.25);
  });

  it("still passes through the same poses", () => {
    const list = poses(open());
    const is = (pose: Pose, x: number, sx: number, sy: number) => {
      expect(pose.x).toBeCloseTo(x, 1);
      expect(pose.sx).toBeCloseTo(sx, 3);
      expect(pose.sy).toBeCloseTo(sy, 3);
    };
    is(poseAt(list, 0), 400, 0.2, 0.15);
    expect(poseAt(list, 0.12).sx).toBeCloseTo(0.16, 3);
    expect(poseAt(list, 0.34).x).toBeCloseTo(220, 1);
    is(poseAt(list, 0.62), 0, 1.16, 1.16);
    is(poseAt(list, 1), 0, 1, 1);

    const home = poses(close());
    is(poseAt(home, 0), 0, 1, 1);
    is(poseAt(home, 1), 400, 0.2, 0.15);
  });

  it("keeps the offsets in order from 0 to 1", () => {
    for (const keyframes of [open(), close()]) {
      const offsets = keyframes.map((frame) => frame.offset!);
      expect(offsets[0]).toBe(0);
      expect(offsets.at(-1)).toBe(1);
      expect([...offsets].sort((a, b) => a - b)).toEqual(offsets);
    }
  });
});

describe("the return ghost", () => {
  it("is counter-scaled at the same instants as the panel, so it never warps", () => {
    const panel = poses(buildMorphKeyframes("close", 0.2, 0.15, { preset: MENU_PRESET }));
    const ghost = poses(buildGhostReturnKeyframes(0.2, 0.15, MENU_PRESET));
    expect(ghost.map((pose) => pose.at)).toEqual(panel.map((pose) => pose.at));
    ghost.forEach((pose, i) => {
      // What is seen is the two scales together: close to life size all the way.
      expect(pose.sx * panel[i]!.sx).toBeGreaterThan(0.8);
      expect(pose.sx * panel[i]!.sx).toBeLessThanOrEqual(1.001);
    });
  });
});
