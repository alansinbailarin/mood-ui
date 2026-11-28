import type { TourItem, TourTargetResolver } from "../../../interfaces/feedback/Tour.interface";

/** How long a step waits for its target (the page's data, a tab its `before` opened) before it is left out. */
export const TOUR_ANCHOR_TIMEOUT = 1500;

/**
 * The element that draws a target: itself, or for a wrapper with `display: contents` its first child that has a box; for one marked
 * `data-tour-frame="tablist"` (a Tabs root, which holds the panels too) only its line of tabs. Null for one that is hidden, inert or has no size.
 */
export function tourAnchorBox(element: HTMLElement): HTMLElement | null {
  if (element.dataset.tourFrame === "tablist") {
    const tabs = element.querySelector<HTMLElement>("[role='tablist']");
    if (tabs) return tourAnchorBox(tabs);
  }
  const style = getComputedStyle(element);
  if (style.display === "contents") {
    for (const child of Array.from(element.children)) {
      const box = child instanceof HTMLElement ? tourAnchorBox(child) : null;
      if (box) return box;
    }
    return null;
  }
  if (style.visibility === "hidden" || element.closest("[hidden], [inert]")) return null;
  const rect = element.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0 ? element : null;
}

/** The element a step points at right now, as `tourAnchorBox` measures it, or null: no target, none on the page, one that does not show. */
export function findTourTarget(step: TourItem, resolve?: TourTargetResolver): HTMLElement | null {
  const { target } = step;
  if (target === undefined) return null;
  try {
    if (typeof target === "string") {
      if (resolve) {
        const found = resolve(target, step);
        return found ? tourAnchorBox(found) : null;
      }
      for (const element of Array.from(document.querySelectorAll<HTMLElement>(target))) {
        const box = tourAnchorBox(element);
        if (box) return box;
      }
      return null;
    }
    const element = typeof target === "function" ? target() : target;
    return element ? tourAnchorBox(element) : null;
  } catch {
    return null;
  }
}

/** The target once `find` gives it, or null after `timeout`: the page may still be loading what it points at. */
export function waitForTourTarget(find: () => HTMLElement | null, timeout = TOUR_ANCHOR_TIMEOUT): Promise<HTMLElement | null> {
  const now = find();
  if (now || timeout <= 0) return Promise.resolve(now);
  return new Promise((resolve) => {
    const observer = new MutationObserver(() => {
      const found = find();
      if (found) finish(found);
    });
    function finish(found: HTMLElement | null): void {
      observer.disconnect();
      clearTimeout(timer);
      resolve(found);
    }
    const timer = setTimeout(() => finish(find()), timeout);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true });
  });
}
