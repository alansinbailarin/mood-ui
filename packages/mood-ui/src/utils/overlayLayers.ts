/**
 * The stack of floating layers.
 *
 * Dialogs, sheets, popovers, menus, modals, drawers, select lists and dropdowns
 * are all teleported to <body>, so `panel.contains(target)` cannot tell a press
 * "outside" from a press in a list or calendar opened from inside the panel.
 * The order of opening can: whatever opened later sits above, except that a
 * field popover is painted over every dialog. Each of them joins this stack
 * while it is open, and only the top one answers an outside press, Escape or a
 * pull-to-close wheel.
 */
import { getCurrentScope, onScopeDispose, watch } from "vue";

export interface OverlayLayerOptions {
  /** The layer's panel, or null while it is not rendered. */
  element: () => Element | null | undefined;
  /** What opens the layer: part of it although outside its panel. */
  anchor?: () => Element | null | undefined;
  /** False: no press closes it, so it keeps none from the layers under it. */
  takesPress?: boolean;
  /** False: it has no Escape of its own, so Escape goes to the layers under it. */
  takesEscape?: boolean;
  /**
   * True for the field popovers (`usePopover`): they are painted over dialogs
   * and modals, so one left open under a newer overlay is still above it.
   */
  raised?: boolean;
}

export interface OverlayLayer {
  /** True when no open layer sits above this one. */
  isTop(event?: Event): boolean;
  /** True when the event is this layer's to dismiss on: top, and outside it. */
  isOutside(event: Event): boolean;
  /** True when `target` is in something floating above the layer. */
  isAbove(target: EventTarget | null): boolean;
}

/**
 * Marks floating chrome that belongs to no layer (toasts, the tour): a press in
 * it dismisses nothing.
 */
export const OVERLAY_IGNORE_ATTRIBUTE = "data-modo-overlay-ignore";

interface Entry extends OverlayLayerOptions {
  order: number;
  /** Where it is painted: raised layers first, then the order of opening. */
  rank: number;
}

interface Snapshot {
  /** Rank of the layer a press or wheel belonged to when the event started. */
  press: number;
  /** Rank of the layer Escape belonged to. */
  escape: number;
  /** Order of the last layer opened when the event started. */
  last: number;
}

const RAISED = 1e12;

/** In opening order. */
const entries = new Set<Entry>();
const snapshots = new WeakMap<Event, Snapshot>();
let opened = 0;

const WATCHED_EVENTS = ["pointerdown", "keydown", "wheel"] as const;

/** A panel hidden with `display: none` is not a layer anybody can see. */
function isShown(element: Element | null | undefined): boolean {
  return !!element?.isConnected && (element.checkVisibility?.() ?? true);
}

/**
 * The stack as it was when the event started. Every layer reads the same
 * answer, so one that closes first does not hand the same press or key to the
 * one under it.
 */
function snapshot(event?: Event): Snapshot {
  const taken = event && snapshots.get(event);
  if (taken) return taken;
  const value = { press: 0, escape: 0, last: opened };
  for (const entry of entries) {
    if (!isShown(entry.element())) continue;
    if (entry.takesPress !== false) value.press = Math.max(value.press, entry.rank);
    if (entry.takesEscape !== false) value.escape = Math.max(value.escape, entry.rank);
  }
  if (event) snapshots.set(event, value);
  return value;
}

// On `window` in the capture phase: ahead of any handler that could close a layer.
function record(event: Event): void {
  snapshot(event);
}

function listen(on: boolean): void {
  for (const type of WATCHED_EVENTS) {
    if (on) window.addEventListener(type, record, { capture: true, passive: true });
    else window.removeEventListener(type, record, { capture: true });
  }
}

/** True when `other` is above `entry`: painted over it, or opened from inside it. */
function isOver(other: Entry, entry: Entry): boolean {
  if (other.rank > entry.rank) return true;
  const from = other.anchor?.();
  return other.order > entry.order && !!from && !!entry.element()?.contains(from);
}

/** True when `target` is in something floating above `entry`. */
function isFloatingAbove(entry: Entry, target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  let owned = false;
  const panel = target.closest(".modo-popover");
  for (const other of entries) {
    const element = other.element();
    if (!element) continue;
    if (element === panel) owned = true;
    if (other !== entry && element.contains(target) && isOver(other, entry)) return true;
  }

  const own = entry.element() ?? null;
  const chrome = target.closest(`[${OVERLAY_IGNORE_ATTRIBUTE}]`);
  if (chrome && !chrome.contains(own)) return true;

  // A PopoverPanel the app opens with its own state is in no stack: leave
  // presses in it alone, unless this layer was opened from inside it.
  const anchor = entry.anchor?.() ?? null;
  return !!panel && !owned && !panel.contains(own) && !panel.contains(anchor);
}

/**
 * Joins the stack while `open()` is true. Call it in `setup`: a parent's layer
 * is then always below the layers its children open.
 */
export function useOverlayLayer(
  open: () => boolean,
  options: OverlayLayerOptions,
): OverlayLayer {
  let entry: Entry | null = null;

  function release(): void {
    if (!entry) return;
    entries.delete(entry);
    entry = null;
    if (entries.size === 0) listen(false);
  }

  watch(
    open,
    (isOpen) => {
      if (!isOpen) return release();
      if (entry || typeof window === "undefined") return;
      const order = ++opened;
      entry = { ...options, order, rank: options.raised ? RAISED + order : order };
      if (entries.size === 0) listen(true);
      entries.add(entry);
    },
    { immediate: true },
  );
  if (getCurrentScope()) onScopeDispose(release);

  function isTop(event?: Event): boolean {
    if (!entry) return false;
    const { press, escape, last } = snapshot(event);
    const top = event?.type === "keydown" ? escape : press;
    return entry.rank >= top && entry.order <= last;
  }

  function isOutside(event: Event): boolean {
    const target = event.target;
    if (!entry || !(target instanceof Node) || !isTop(event)) return false;
    if (entry.element()?.contains(target)) return false;
    if (entry.anchor?.()?.contains(target)) return false;
    return !isAbove(target);
  }

  function isAbove(target: EventTarget | null): boolean {
    return !!entry && isFloatingAbove(entry, target);
  }

  return { isTop, isOutside, isAbove };
}

/**
 * For a wheel gesture that closes a layer from anywhere on the page: false when
 * a layer is open above, or the wheel turns in something floating above (a
 * nested list scrolls itself).
 */
export function ownsWheel(layer: OverlayLayer, panel: Element, event: Event): boolean {
  if (!layer.isTop(event)) return false;
  return panel.contains(event.target as Node) || !layer.isAbove(event.target);
}

/** True when the Escape is this layer's to act on. */
export function isEscapeFor(layer: OverlayLayer, event: KeyboardEvent): boolean {
  return event.key === "Escape" && !event.defaultPrevented && layer.isTop(event);
}

/**
 * For a layer that traps Tab: brings back one pressed outside its panel. `items`
 * are the panel's focusables and `from` the last thing focused in it, where the
 * Tab carries on. Left alone: a Tab in something floating above the layer.
 */
export function trapStrayTab(
  layer: OverlayLayer,
  event: KeyboardEvent,
  panel: HTMLElement,
  items: HTMLElement[],
  from: HTMLElement | null,
): void {
  if (event.defaultPrevented || !layer.isTop(event) || layer.isAbove(event.target)) return;
  event.preventDefault();
  const back = event.shiftKey;
  const stops = items.filter((item) => item.getAttribute("tabindex") !== "-1");
  if (back) stops.reverse();
  const side = back ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING;
  const next = from && panel.contains(from)
    ? stops.find((stop) => from.compareDocumentPosition(stop) & side)
    : undefined;
  (next ?? stops[0] ?? panel).focus();
}
