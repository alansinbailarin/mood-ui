import { computed, ref, shallowRef } from "vue";
import type { TourItem } from "../../../interfaces/feedback/Tour.interface";

export interface TourStepsOptions {
  /** The steps as the app gave them, asked each time a tour starts. */
  steps: () => TourItem[];
  /** The element of a step that has a target, once it shows; null when it never does. */
  locate: (item: TourItem) => Promise<HTMLElement | null>;
  /** A step is on screen. `total` is how many will show, which falls when a step turns out not to. */
  onShow?: (at: number, item: TourItem, total: number) => void;
}

/** `shown`: a step is up. `stale`: a newer move won. `empty`: no step is left to show. `nothing`: no step could show, so the tour never began. */
export type TourMove = "shown" | "stale" | "empty" | "nothing";

/** A step's `when`; one that throws says no. */
function allowed(item: TourItem): boolean {
  try {
    return item.when ? item.when() === true : true;
  } catch {
    return false;
  }
}

/**
 * The machine of a tour, with no screen in it. `start` keeps the steps that can show (their `when`, and for a step with no `before` a
 * target that is there after a short wait), `next` and `back` show one at a time and drop a step that cannot show when its turn
 * comes, and `stop` ends it. A newer move wins over one still waiting for its target, and a tour with nothing to show does not begin.
 */
export function useTourSteps(options: TourStepsOptions) {
  const running = ref(false);
  const planned = shallowRef<TourItem[]>([]);
  const index = ref(0);
  const target = shallowRef<HTMLElement | null>(null);
  const step = computed(() => (running.value ? (planned.value[index.value] ?? null) : null));
  const total = computed(() => planned.value.length);
  const shown = new Set<string>();
  let lastId: string | null = null;
  let turn = 0;

  /** Runs a step's `before`, then finds its target: the element, undefined for a card with no target, null when it cannot show. */
  async function reach(item: TourItem): Promise<HTMLElement | undefined | null> {
    try {
      await item.before?.();
    } catch {
      return null;
    }
    return item.target === undefined ? undefined : options.locate(item);
  }

  /** Starts a tour; `stale` when one is running or a newer call came first. */
  async function start(): Promise<TourMove> {
    if (running.value) return "stale";
    const mine = ++turn;
    const candidates = options.steps().filter(allowed);
    const present = await Promise.all(candidates.map((each) => (each.target !== undefined && !each.before ? options.locate(each) : Promise.resolve(true))));
    const keep = candidates.filter((_, at) => present[at] !== null);
    if (mine !== turn || running.value) return "stale";
    if (keep.length === 0) return "nothing";
    shown.clear();
    lastId = null;
    planned.value = keep;
    index.value = 0;
    target.value = null;
    running.value = true;
    return show(0);
  }

  /** Shows the step at `at`, or the next one that can show. */
  async function show(at: number): Promise<TourMove> {
    const mine = ++turn;
    while (at < planned.value.length) {
      const item = planned.value[at]!;
      const found = await reach(item);
      if (mine !== turn) return "stale";
      if (found !== null) {
        index.value = at;
        target.value = found ?? null;
        shown.add(item.id);
        lastId = item.id;
        options.onShow?.(at, item, planned.value.length);
        return "shown";
      }
      planned.value = planned.value.filter((_, each) => each !== at);
    }
    return "empty";
  }

  /** The next step; `empty` after the last (the tour is done). */
  function next(): Promise<TourMove> {
    return index.value >= planned.value.length - 1 ? Promise.resolve("empty") : show(index.value + 1);
  }

  /** The step before, if there is one. */
  function back(): Promise<TourMove> {
    return index.value > 0 ? show(index.value - 1) : Promise.resolve("stale");
  }

  /** Ends the tour and cancels any move still waiting; what it showed, or null when none was running. */
  function stop(): { shown: number; lastId: string | null } | null {
    turn++;
    if (!running.value) return null;
    running.value = false;
    planned.value = [];
    target.value = null;
    return { shown: shown.size, lastId };
  }

  return { running, step, index, total, target, start, show, next, back, stop };
}
