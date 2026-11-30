import type { PopoverPlacement } from "../../composables/usePopover";

/** What a step points at: a CSS selector (or, with `resolveTarget`, whatever the app's resolver understands), an element, or a getter. */
export type TourTarget = string | HTMLElement | (() => HTMLElement | null);

/** One card of a tour. */
export interface TourItem {
  /** Unique within the tour. */
  id: string;
  /** What the card points at. None: a card in the middle of the screen. */
  target?: TourTarget;
  /** Already translated. */
  title: string;
  /** Already translated. */
  body: string;
  /** Where the card goes against the target; it flips when it does not fit. @default 'bottom-start' */
  placement?: PopoverPlacement;
  /** False (or a throw) leaves the step out. */
  when?: () => boolean;
  /** Runs before the step shows (open a tab, a section); a failure leaves the step out. */
  before?: () => void | Promise<void>;
}

/** The words of the default card and of the screen reader's announcement. `progress` takes `{current}` and `{total}`; `announce` also `{title}`. */
export interface TourLabels {
  next: string;
  back: string;
  done: string;
  skip: string;
  progress: string;
  announce: string;
}

export type TourEndReason = "done" | "skip" | "closed";

/** What `end` carries: how the tour stopped, how many different steps showed, and the last one. */
export interface TourEnd {
  reason: TourEndReason;
  shown: number;
  lastId: string | null;
}

/** The space a fixed header (`top`: its bottom edge) and a sidebar (`left`: its right edge) take. `bar` is the header itself: a target inside it needs no scroll. */
export interface TourChrome {
  top: number;
  left: number;
  bar?: Element | null;
}

export type TourTargetResolver = (target: string, step: TourItem) => HTMLElement | null;

export interface Tour {
  /** v-model:open. True starts the tour; false ends it (reason `closed`). @default false */
  open?: boolean;
  /** v-model:index. The step shown, from 0, counting only the steps that can show. A different value moves to that step. @default 0 */
  index?: number;
  steps: TourItem[];
  /** Overrides the provider's `tour` words, word by word. */
  labels?: Partial<TourLabels>;
  /** Finds the element of a string target; without it a string is a CSS selector. */
  resolveTarget?: TourTargetResolver;
  /** The room a fixed header and sidebar take, asked each time a card is placed. */
  chrome?: () => TourChrome;
  /** The shade swallows clicks, so the target cannot be used mid tour. @default true */
  blockTarget?: boolean;
  /** How long a step waits for its target before it is left out (ms). @default 1500 */
  anchorTimeout?: number;
}

/** What the `#card` slot gets. `index` counts from 0, `position` from 1. */
export interface TourCardSlot {
  step: TourItem;
  index: number;
  position: number;
  total: number;
  last: boolean;
  titleId: string;
  labels: TourLabels;
  next: () => void;
  back: () => void;
  skip: () => void;
}
