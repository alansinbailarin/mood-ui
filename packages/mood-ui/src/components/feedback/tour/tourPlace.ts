/** The air between a target and its card, and between the card and the screen's edge. */
const GAP = 12;
const MARGIN = 16;

export interface PlaceInput {
  /** The target's box, against the viewport. */
  box: { top: number; bottom: number; left: number; right: number };
  /** The viewport's size. */
  viewport: { width: number; height: number };
  /** The card's size. */
  card: { width: number; height: number };
  /** Where the page's content starts: the bottom of the top bar and the right edge of the menu, which the card must not cover. */
  inset: { top: number; left: number };
  /** The target sits in the top bar itself (fixed or sticky): it needs no scroll and the card goes below it. */
  chrome: boolean;
  /** On a phone the card is always pinned to the bottom. */
  phone: boolean;
  /** The page has already been scrolled for this step, so it has nothing more to give. */
  scrolled: boolean;
}

/**
 * `below` or `above` the target, `right` or `left` of it (then `at` is the card's corner), or `pinned` to the bottom of the viewport.
 * `cover` is the corner of the screen the pinned card holds, with its air: whatever of the target lies at or right of `left` and at or
 * below `top` is not cut. Set only when the card really sits over the target, so a target the card does not cover is cut whole.
 */
export interface Place {
  mode: "below" | "above" | "right" | "left" | "pinned";
  /** How far to scroll the page, positive down, before the card is placed (0: none). */
  scroll: number;
  at?: { top: number; left: number };
  cover: { left: number; top: number } | null;
}

/**
 * Where a step's card goes: below the target when it fits, else beside it (right, then left, level with its top) inside the content,
 * else above when the target sits in the lower half (never over the top bar or the page's head), else the page scrolls so the
 * target's top sits under the top bar and the card fits below it. A target too tall for that, or one the page cannot scroll enough,
 * gets the card pinned to the bottom (right corner, the whole width on a phone) and only what the card covers cut away. A target in
 * the top bar needs no scroll; one scrolled out of sight is brought back.
 */
export function placeStep({ box, viewport, card, inset, chrome, phone, scrolled }: PlaceInput): Place {
  const height = box.bottom - box.top;
  const room = viewport.height - MARGIN - card.height - GAP;
  const pin = (scroll: number): Place => {
    const x = phone ? MARGIN : viewport.width - MARGIN - card.width;
    const covered = phone || (box.right > x && box.left < viewport.width - MARGIN);
    return { mode: "pinned", scroll: scrolled ? 0 : Math.round(scroll), cover: covered ? { left: phone ? 0 : x - GAP, top: room } : null };
  };
  if (chrome) return phone ? pin(0) : { mode: "below", scroll: 0, cover: null };
  if (phone) {
    const tall = height > room - inset.top;
    return pin(tall ? box.top - inset.top : box.top < inset.top ? box.top - inset.top : Math.max(0, box.bottom - room));
  }
  if (box.top >= inset.top && box.bottom + GAP + card.height <= viewport.height - MARGIN) return { mode: "below", scroll: 0, cover: null };
  const top = Math.min(box.top, viewport.height - MARGIN - card.height);
  // A target below the fold gets no card beside it: the page scrolls to it first (below).
  if (box.top >= inset.top && box.top <= viewport.height - MARGIN && top >= inset.top) {
    const rightAt = box.right + GAP;
    if (rightAt + card.width <= viewport.width - MARGIN) return { mode: "right", scroll: 0, at: { top, left: rightAt }, cover: null };
    const leftAt = box.left - GAP - card.width;
    if (leftAt >= Math.max(MARGIN, inset.left)) return { mode: "left", scroll: 0, at: { top, left: leftAt }, cover: null };
  }
  if (height + GAP + card.height > viewport.height - inset.top - MARGIN) return pin(box.top - inset.top);
  if (box.top >= viewport.height / 2 && box.top - GAP - card.height >= inset.top && box.bottom <= viewport.height) return { mode: "above", scroll: 0, cover: null };
  return scrolled ? pin(0) : { mode: "below", scroll: Math.floor(box.top - inset.top), cover: null };
}

/** The scrollable ancestor of an element (the page's own panel, or the document). */
export function scrollerOf(element: HTMLElement): HTMLElement | Element {
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    const { overflowY } = getComputedStyle(parent);
    if ((overflowY === "auto" || overflowY === "scroll") && parent.scrollHeight > parent.clientHeight) return parent;
  }
  return document.scrollingElement ?? document.documentElement;
}

/** Scrolls the target's page by `delta` pixels and resolves when it has stopped (or after a moment, where scrollend is missing). */
export function scrollPageBy(element: HTMLElement, delta: number): Promise<void> {
  if (delta === 0) return Promise.resolve();
  const scroller = scrollerOf(element);
  const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const before = scroller.scrollTop;
  scroller.scrollBy({ top: delta, behavior: smooth ? "smooth" : "auto" });
  if (!smooth) return Promise.resolve();
  return new Promise((resolve) => {
    const target = scroller === document.scrollingElement ? document : scroller;
    const finish = () => {
      target.removeEventListener("scrollend", finish);
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(finish, 700);
    if (scroller.scrollTop === before && delta < 0 && before === 0) return finish();
    target.addEventListener("scrollend", finish);
  });
}
