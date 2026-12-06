/**
 * Geometry for the tooltip arrow — a square rotated 45° that straddles one edge
 * of the panel, so only the outward-facing corner shows past it.
 *
 * Two things make the arrow read as a diamond instead of a tip:
 *
 * 1. Its rotated silhouette is wider than its box. An 8px square spans
 *    8 * √2 ≈ 11.3px once rotated, so it needs half of that — plus the panel's
 *    corner radius — of clearance from either end of the edge. Park it closer
 *    and a side corner pokes out past the rounded corner, outside the panel's
 *    silhouette.
 * 2. The cross-axis value points at the *centre* of the trigger, so it has to
 *    be applied as a centre, not as the box's leading edge. Using it raw as
 *    `left`/`top` shifts the arrow by half its size — invisible on a wide
 *    tooltip, decisive on a narrow one.
 */

/** Side of the (unrotated) arrow square, in px. Must match the `w-2 h-2` class. */
export const TOOLTIP_ARROW_SIZE = 8;

/** Half the arrow's rotated width: 8 * √2 / 2 ≈ 5.66, rounded up. */
const ARROW_HALF_DIAGONAL = 6;

/** Corner radius in px per `ModoRadius`, matching the panel's `rounded-*`. */
const PANEL_CORNER_RADIUS: Record<string, number> = {
  none: 0,
  small: 2,
  medium: 6,
  large: 8,
};

/**
 * Minimum distance from either end of the panel edge at which the arrow's
 * centre may sit. `full` has no straight edge to sit on, so it reports an inset
 * large enough to force the centred fallback below.
 */
export function tooltipArrowInset(radius: string, panelSize: number): number {
  if (radius === "full") return panelSize;
  return (PANEL_CORNER_RADIUS[radius] ?? PANEL_CORNER_RADIUS.medium) + ARROW_HALF_DIAGONAL;
}

/**
 * Centre of the arrow along the panel edge, in panel-local px.
 *
 * `triggerCentre` is where the arrow would ideally point. A panel too small to
 * hold the arrow anywhere clear of both corners gets it centred instead — that
 * is the small-tooltip case, where clamping to `[inset, panelSize - inset]`
 * inverts (the upper bound falls below the lower one) and pushed the arrow off
 * the wrong end of the panel.
 */
export function tooltipArrowCross(
  triggerCentre: number,
  panelSize: number,
  inset: number,
): number {
  if (panelSize <= inset * 2) return panelSize / 2;
  return Math.min(Math.max(triggerCentre, inset), panelSize - inset);
}

/** How far inside the straight line of the edge a rounded outline runs at `x`. */
function sag(x: number, edge: number, radius: number): number {
  const r = Math.min(radius, edge / 2);
  const into = r - Math.max(0, Math.min(x, edge - x));
  return into > 0 ? r - Math.sqrt(Math.max(0, r * r - into * into)) : 0;
}

const HALF_DIAGONAL = (TOOLTIP_ARROW_SIZE * Math.SQRT2) / 2;

/**
 * How far to push the arrow into the panel so the ends of its base lie on the
 * outline. On a curved edge (a small pill has no straight one) the edge rises
 * away from the arrow's side corners, which then hang in the air. `radius` is
 * the corner's in px; some tip always keeps showing.
 */
export function tooltipArrowSink(cross: number, edge: number, radius: number): number {
  return Math.min(HALF_DIAGONAL - 2, Math.max(sag(cross - HALF_DIAGONAL, edge, radius), sag(cross + HALF_DIAGONAL, edge, radius)));
}

/** Corner radius in px for a `ModoRadius`; `full` is half of whatever the panel is. */
export function tooltipCornerPx(radius: string): number {
  return radius === "full" ? Number.POSITIVE_INFINITY : (PANEL_CORNER_RADIUS[radius] ?? PANEL_CORNER_RADIUS.medium!);
}

/** How far the tip reaches under the outline, to cover the panel's border. */
const UNDER = 1;

/**
 * A `clip-path` that paints only the tip: the turned square, cut along the
 * panel's outline. What reached further in showed as a second shade over a
 * panel that lets the page through. `side` is where the panel is from its
 * trigger; the points are in the square's own box, before it is turned.
 */
export function tooltipArrowClip(
  side: "top" | "bottom" | "left" | "right",
  cross: number,
  edge: number,
  radius: number,
  sink: number,
): string {
  // `along` the edge from the arrow's centre, `out` from the straight edge away from the panel.
  const base: [number, number][] = [];
  for (let step = -8; step <= 8; step++) {
    const along = (step / 8) * HALF_DIAGONAL;
    const reach = HALF_DIAGONAL - Math.abs(along);
    const out = Math.max(-sag(cross + along, edge, radius) - UNDER, -sink - reach);
    if (out <= -sink + reach) base.push([along, out]);
  }
  const outline: [number, number][] = [...base];
  const first = base[0]!;
  const last = base.at(-1)!;
  // Down the two outer faces to the tip.
  outline.push([last[0], HALF_DIAGONAL - Math.abs(last[0]) - sink], [0, HALF_DIAGONAL - sink], [first[0], HALF_DIAGONAL - Math.abs(first[0]) - sink]);
  const points = outline.map(([along, out]) => {
    const away = out + sink;
    const dx = side === "left" ? away : side === "right" ? -away : along;
    const dy = side === "top" ? away : side === "bottom" ? -away : along;
    // Undo the 45 degree turn, then as a share of the square.
    const x = 50 + ((dx + dy) / Math.SQRT2 / TOOLTIP_ARROW_SIZE) * 100;
    const y = 50 + ((dy - dx) / Math.SQRT2 / TOOLTIP_ARROW_SIZE) * 100;
    return `${Number(x.toFixed(1))}% ${Number(y.toFixed(1))}%`;
  });
  return `polygon(${points.join(", ")})`;
}
