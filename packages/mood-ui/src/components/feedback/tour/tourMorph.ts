import { prefersReducedMotion } from "../../../utils/morph/morphEngine";

/** What can start a tour and have the card born from it. */
const CONTROL = 'button, a[href], [role="button"], [role="menuitem"]';

/** The control an element is or sits in. */
export function controlOf(element: EventTarget | Element | null | undefined): HTMLElement | null {
  const control = element instanceof Element ? element.closest(CONTROL) : null;
  return control instanceof HTMLElement ? control : null;
}

export function canMorph(): boolean {
  return typeof Element !== "undefined" && typeof Element.prototype.animate === "function" && !prefersReducedMotion();
}

/** On screen, so there is somewhere to fly from or fold into. */
export function inSight(element: HTMLElement | null): element is HTMLElement {
  if (!element?.isConnected || element.checkVisibility?.({ checkVisibilityCSS: true, checkOpacity: true }) === false) return false;
  const box = element.getBoundingClientRect();
  return box.width > 0 && box.height > 0 && box.bottom > 0 && box.right > 0 && box.top < window.innerHeight && box.left < window.innerWidth;
}

/** Drops the flights in the air, not the CSS transitions and animations under way. */
export function land(element: Element): void {
  for (const animation of element.getAnimations?.() ?? []) {
    if (!("transitionProperty" in animation) && !("animationName" in animation)) animation.cancel();
  }
}

/** How long the card takes from one step to the next, as the style says it. */
function glideMs(element: Element): number {
  const raw = getComputedStyle(element).getPropertyValue("--modo-tour-duration").trim();
  const value = Number.parseFloat(raw);
  if (Number.isNaN(value)) return 420;
  return raw.endsWith("ms") ? value : value * 1000;
}

/** On its way to another step the card stretches along the way and blurs, most at the fastest point. */
export function stretch(panel: HTMLElement, from: { x: number; y: number }, to: { x: number; y: number }): void {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.hypot(dx, dy);
  const duration = glideMs(panel);
  if (distance < 24 || duration <= 0) return;
  const reach = Math.min(1, distance / 500);
  const across = Math.abs(dx) / distance;
  const down = Math.abs(dy) / distance;
  const wide = 1 + reach * (0.14 * across - 0.08 * down);
  const tall = 1 + reach * (0.14 * down - 0.08 * across);
  // Each half eases on its own, so the stretch turns round at rest at its widest.
  panel.animate(
    [
      { scale: "1 1", filter: "blur(0px)", easing: "ease-in-out" },
      { scale: `${wide.toFixed(3)} ${tall.toFixed(3)}`, filter: `blur(${(4 * reach).toFixed(1)}px)`, offset: 0.5, easing: "ease-in-out" },
      { scale: "1 1", filter: "blur(0px)" },
    ],
    { duration },
  );
}

/** A step's words come in out of a blur, so the old ones are not seen being swapped. */
export function freshen(card: HTMLElement): void {
  card.animate(
    [
      { opacity: 0, filter: "blur(4px)" },
      { opacity: 1, filter: "blur(0px)" },
    ],
    { duration: glideMs(card) * 0.7, easing: "ease-out" },
  );
}
