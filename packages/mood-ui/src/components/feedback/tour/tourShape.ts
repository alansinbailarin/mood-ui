/** The room around a target inside the spotlight's cut. */
const PADDING = 8;

/** mood-ui's corners (PopoverPanel's rounded-sm, -md, -xl and -2xl) in pixels, so the cut wears the person's radius. */
const RADII: Record<string, number> = { none: 0, small: 4, medium: 6, large: 12, full: 16 };

export interface Viewport {
  width: number;
  height: number;
}

export interface Hole {
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
  /** A card sits over the hole's foot: what lies at or right of `x` and at or below `y` (screen pixels) is not cut. */
  notch?: { x: number; y: number };
}

/** The corner's radius in pixels of mood-ui's radius name; medium when there is none. */
export function radiusOf(radius: string | undefined): number {
  return RADII[radius ?? "medium"] ?? 6;
}

/**
 * The cut around a target's box: padded, kept inside the screen, its corners never rounder than half its side. `cover` is the corner of
 * the screen a card holds: the cut loses only what lies there (a step down for a card under the target's right part, a plain trim when
 * the card spans the target's whole width or height), so the rest of a wide target stays lit.
 */
export function holeAround(
  box: { left: number; top: number; width: number; height: number },
  radius: number,
  viewport: Viewport,
  cover: { left: number; top: number } | null = null,
): Hole {
  const x = Math.max(0, box.left - PADDING);
  const y = Math.max(0, box.top - PADDING);
  let width = Math.max(0, Math.min(viewport.width, box.left + box.width + PADDING) - x);
  let height = Math.max(0, Math.min(viewport.height, box.top + box.height + PADDING) - y);
  let notch: Hole["notch"];
  if (cover && cover.left < x + width && cover.top < y + height) {
    if (cover.left <= x) height = Math.max(0, cover.top - y);
    else if (cover.top <= y) width = Math.max(0, cover.left - x);
    else notch = { x: cover.left, y: cover.top };
  }
  const hole: Hole = { x, y, width, height, radius: Math.min(radius, width / 2, height / 2) };
  return notch ? { ...hole, notch } : hole;
}

type Point = [number, number];

/** The cut's corners, clockwise: a rectangle, or an L when a card takes its bottom right corner. */
function corners({ x, y, width: w, height: h, notch }: Hole): Point[] {
  if (!notch) return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  return [[x, y], [x + w, y], [x + w, notch.y], [notch.x, notch.y], [notch.x, y + h], [x, y + h]];
}

/** The closed outline of the cut, every corner rounded by the hole's radius (less where an edge is short), the arcs turning with the corner. */
function outline(hole: Hole): string {
  const points = corners(hole);
  const r = Math.max(0, hole.radius);
  const bends = points.map((at, i) => {
    const before = points[(i + points.length - 1) % points.length]!;
    const after = points[(i + 1) % points.length]!;
    const lengthIn = Math.abs(at[0] - before[0]) + Math.abs(at[1] - before[1]);
    const lengthOut = Math.abs(after[0] - at[0]) + Math.abs(after[1] - at[1]);
    const radius = Math.min(r, lengthIn / 2, lengthOut / 2);
    const inward: Point = [Math.sign(at[0] - before[0]), Math.sign(at[1] - before[1])];
    const outward: Point = [Math.sign(after[0] - at[0]), Math.sign(after[1] - at[1])];
    return {
      radius,
      from: [at[0] - inward[0] * radius, at[1] - inward[1] * radius] as Point,
      to: [at[0] + outward[0] * radius, at[1] + outward[1] * radius] as Point,
      sweep: inward[0] * outward[1] - inward[1] * outward[0] > 0 ? 1 : 0,
    };
  });
  const first = bends[0]!;
  let path = `M${first.to[0]} ${first.to[1]}`;
  let at = first.to;
  for (const bend of [...bends.slice(1), first]) {
    path += `${at[1] === bend.from[1] ? "H" : "V"}${at[1] === bend.from[1] ? bend.from[0] : bend.from[1]}`;
    path += `A${bend.radius} ${bend.radius} 0 0 ${bend.sweep} ${bend.to[0]} ${bend.to[1]}`;
    at = bend.to;
  }
  return `${path}Z`;
}

/** The shade over the screen with the hole cut out (drawn after it, for `fill-rule="evenodd"`), or the whole screen without one. */
export function spotlightPath(viewport: Viewport, hole: Hole | null): string {
  const screen = `M0 0H${viewport.width}V${viewport.height}H0Z`;
  if (!hole || hole.width <= 0 || hole.height <= 0) return screen;
  return `${screen}${outline(hole)}`;
}

/** The line round the cut, `inset` pixels inside it (half the stroke's width keeps a stroke wholly inside the cut), or null with no cut. */
export function ringPath(hole: Hole | null, inset: number): string | null {
  if (!hole || hole.width <= 2 * inset || hole.height <= 2 * inset) return null;
  const inner: Hole = { x: hole.x + inset, y: hole.y + inset, width: hole.width - 2 * inset, height: hole.height - 2 * inset, radius: Math.max(0, hole.radius - inset) };
  return outline(hole.notch ? { ...inner, notch: { x: hole.notch.x - inset, y: hole.notch.y - inset } } : inner);
}
