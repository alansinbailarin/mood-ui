<template>
  <Teleport to="body">
    <Transition name="modo-tour-fade">
      <div
        v-if="engine.step.value"
        class="modo-tour"
        data-modo-overlay-ignore=""
        :data-block="blockTarget ? 'true' : 'false'"
        data-tour-part="shade"
        @pointerdown="swallow"
        @click="swallow"
      >
        <div class="modo-tour__shade" :style="{ clipPath: `path(evenodd, '${spotlight.path.value}')` }" aria-hidden="true" />
        <!-- A fine line round the cut, so the target stands out where the scrim is faint (a dark screen, a phone that takes no blur). -->
        <Transition name="modo-tour-ring">
          <svg v-if="spotlight.ring.value" class="modo-tour__ring-svg" data-tour-part="ring" aria-hidden="true">
            <path class="modo-tour__ring" :d="spotlight.ring.value" fill="none" />
          </svg>
        </Transition>
      </div>
    </Transition>
    <p class="modo-tour__announcer" aria-live="polite" data-tour-part="announcer">{{ announcement }}</p>
  </Teleport>
  <PopoverPanel
    :open="view !== null"
    :class="['modo-tour__panel', phase && `modo-tour__panel--${phase}`]"
    role="presentation"
    :style="panelStyle"
    @update:panel-ref="(element) => (popover.panelRef.value = element)"
  >
    <div
      ref="card"
      role="dialog"
      aria-modal="true"
      :aria-labelledby="titleId"
      tabindex="-1"
      class="modo-tour__card"
      data-tour-part="card"
      data-modo-overlay-ignore=""
      :inert="phase === 'closing' || undefined"
    >
      <template v-if="view">
        <slot name="card" v-bind="view">
          <TourCard
            :title-id="titleId"
            :title="view.step.title"
            :body="view.step.body"
            :current="view.position"
            :total="view.total"
            :last="view.last"
            :labels="view.labels"
            :quiet="phase === 'closing'"
            @back="previous"
            @next="advance"
            @skip="skip"
          />
        </slot>
      </template>
    </div>
    <!-- What the folding card turns back into: the face of the control that started the tour. -->
    <div v-if="phase === 'closing'" class="modo-morph-ghost" aria-hidden="true">
      <span ref="ghost" class="modo-morph-ghost__inner" />
    </div>
  </PopoverPanel>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useId, watch } from "vue";
import { useModoLocale } from "../../../composables/useModoConfig";
import { usePopover, type PopoverPlacement } from "../../../composables/usePopover";
import { interpolate } from "../../../config/ModoLocale";
import { DIALOG_PRESET, runMorph } from "../../../utils/morph/morphEngine";
import { populateGhost } from "../../../utils/morph/morphHelpers";
import type { Tour, TourCardSlot, TourEnd, TourEndReason, TourItem, TourLabels } from "../../../interfaces/feedback/Tour.interface";
import PopoverPanel from "../../layout/PopoverPanel.vue";
import TourCard from "./TourCard.vue";
import { findTourTarget, TOUR_ANCHOR_TIMEOUT, waitForTourTarget } from "./tourAnchor";
import { canMorph, controlOf, freshen, inSight, land, stretch } from "./tourMorph";
import { type Place, placeStep, scrollPageBy } from "./tourPlace";
import { useTourSpotlight } from "./useTourSpotlight";
import { useTourSteps } from "./useTourSteps";
import "../../../utils/morph/morph-trigger.css";
import "./tour.css";

/**
 * A guided tour: a dimmed, blurred shade with a cutout and a ring round each step's target, and a card beside, below or above it (in the
 * middle for a step with no target, pinned to the bottom below 640 px). Where the card goes is `placeStep`'s call: below the target,
 * beside it, above it, or after scrolling the target up under the header; a target too tall for that gets the card pinned to the
 * bottom and only what the card covers cut away. Esc skips, the right arrow and Enter go on, the left arrow goes back; the focus
 * moves into the card, stays in it and goes back where it was at the end; each step is announced. It keeps no seen state, starts
 * nothing by itself and knows no route: that is the app's policy.
 */
const props = withDefaults(defineProps<Tour>(), {
  open: false,
  index: 0,
  labels: undefined,
  resolveTarget: undefined,
  chrome: undefined,
  blockTarget: true,
  anchorTimeout: TOUR_ANCHOR_TIMEOUT,
});
const emit = defineEmits<{
  "update:open": [open: boolean];
  "update:index": [index: number];
  /** A step is up: its index (from 0), its id and how many steps will show. */
  step: [index: number, id: string, total: number];
  end: [end: TourEnd];
}>();
defineSlots<{ card?: (props: TourCardSlot) => unknown }>();

const loc = useModoLocale();
const text = computed<TourLabels>(() => {
  const own = props.labels ?? {};
  const base = loc.value.tour;
  return {
    next: own.next ?? base.next,
    back: own.back ?? base.back,
    done: own.done ?? base.done,
    skip: own.skip ?? base.skip,
    progress: own.progress ?? base.progress,
    announce: own.announce ?? base.announce,
  };
});

const phone = ref(false);
let phoneQuery: MediaQueryList | null = null;
function syncPhone(): void {
  phone.value = phoneQuery?.matches ?? false;
}

const engine = useTourSteps({
  steps: () => props.steps,
  locate: (item) => waitForTourTarget(() => findTourTarget(item, props.resolveTarget), props.anchorTimeout),
  onShow: (at: number, item: TourItem, total: number) => {
    emit("update:index", at);
    emit("step", at, item.id, total);
  },
});
const position = computed(() => engine.index.value + 1);
const announcement = computed(() =>
  engine.step.value ? interpolate(text.value.announce, { current: position.value, total: engine.total.value, title: engine.step.value.title }) : "",
);

/** The side the popover is asked for (placeStep), and the corner the cut leaves to a card pinned over the target. */
const mode = ref<Place["mode"]>("below");
const cover = ref<Place["cover"]>(null);
/** Where the card is. It changes only once the new place is known, so the card goes there in one glide. */
const spot = shallowRef<{ mode: Place["mode"] | "center"; at?: { top: number; left: number } } | null>(null);
/** False for a tour's first place: the card appears there, it does not travel to it. */
const glide = ref(false);
const spotlight = useTourSpotlight(engine.target, cover);
const popover = usePopover({
  placement: () => sideOf(engine.step.value?.placement ?? "bottom-start", mode.value),
  offset: 12,
  closeOnClickOutside: false,
  closeOnEscape: false,
  closeOnScroll: false,
});
const card = ref<HTMLElement | null>(null);
const titleId = useId();
/** Beside a target or in the middle: room for two short sentences, never wider than the screen less its gutters. */
const WIDTH = "min(22rem, calc(100vw - 32px))";
/** A card's height before it is measured. */
const CARD_HEIGHT = 176;
const EASE = "var(--modo-tour-duration, 420ms) cubic-bezier(0.65, 0, 0.35, 1)";
/** The card sits 50 above the shade, whatever `--modo-tour-z` is. */
const CARD_Z = "calc(var(--modo-tour-z, 1250) + 50)";

let returnFocus: Element | null = null;
/** The control that started the tour: the card is born from it and folds back into it. */
let launcher: HTMLElement | null = null;
/** The last button pressed: a click does not focus one in every browser. */
let pressed: { control: HTMLElement; at: number } | null = null;
/** Waiting for its first place, flying out of the launcher, or folding back into it. */
const phase = ref<"" | "waiting" | "opening" | "closing">("");
/** The last card, kept on screen while it folds back. */
const held = shallowRef<TourCardSlot | null>(null);
const ghost = ref<HTMLElement | null>(null);
let leaving = false;
function onWindowPointerDown(event: PointerEvent): void {
  const control = controlOf(event.target);
  pressed = control ? { control, at: Date.now() } : null;
}

/** Ends the tour: what the app hears is `end`, then `update:open`; the focus goes back where it was. */
function finish(reason: TourEndReason): void {
  const last = engine.step.value ? slotProps.value : null;
  const result = engine.stop();
  if (!result) return;
  const folds = !leaving && last !== null && phase.value !== "waiting" && canMorph() && inSight(launcher);
  held.value = folds ? last : null;
  phase.value = folds ? "closing" : "";
  const back = returnFocus;
  returnFocus = null;
  emit("end", { reason, ...result });
  emit("update:open", false);
  if (back instanceof HTMLElement && back.isConnected) back.focus();
}

async function begin(): Promise<void> {
  returnFocus = document.activeElement;
  launcher = controlOf(returnFocus) ?? (pressed && Date.now() - pressed.at < 1000 ? pressed.control : null);
  held.value = null;
  spot.value = null;
  phase.value = canMorph() && inSight(launcher) ? "waiting" : "";
  const result = await engine.start();
  if (result === "nothing") {
    phase.value = "";
    returnFocus = null;
    emit("update:open", false);
  } else if (result === "empty") finish("closed");
}

async function advance(): Promise<void> {
  if ((await engine.next()) === "empty") finish("done");
}
function previous(): void {
  void engine.back();
}
function skip(): void {
  finish("skip");
}

watch(
  () => props.open,
  (open) => {
    if (open) void begin();
    else finish("closed");
  },
);
watch(
  () => props.index,
  (at) => {
    if (engine.running.value && at !== engine.index.value && at >= 0 && at < engine.total.value) void engine.show(at);
  },
);

/** The step's placement on the side the plan chose: `bottom-end` above the target is `top-end`. */
function sideOf(placement: PopoverPlacement, at: Place["mode"]): PopoverPlacement {
  return `${at === "above" ? "top" : "bottom"}-${placement.split("-")[1]}` as PopoverPlacement;
}

/** The panel's height, border and all, for the places measured from the middle or the foot of the screen. */
const cardHeight = ref(CARD_HEIGHT);
let sizer: ResizeObserver | null = null;
function measureCard(): void {
  cardHeight.value = popover.panelRef.value?.offsetHeight || CARD_HEIGHT;
}
watch(card, (element) => {
  sizer?.disconnect();
  sizer = element && typeof ResizeObserver !== "undefined" ? new ResizeObserver(measureCard) : null;
  if (element) sizer?.observe(element);
});

function planFor(target: HTMLElement, isPhone: boolean, scrolled: boolean): Place {
  const chrome = props.chrome?.() ?? { top: 0, left: 0 };
  return placeStep({
    box: target.getBoundingClientRect(),
    viewport: { width: window.innerWidth, height: window.innerHeight },
    card: { width: Math.min(352, window.innerWidth - 32), height: card.value?.offsetHeight || CARD_HEIGHT },
    inset: { top: chrome.top, left: chrome.left },
    chrome: chrome.bar?.contains(target) === true,
    phone: isPhone,
    scrolled,
  });
}

/** The card's top left corner in pixels, for the place it holds. */
function cornerOf(): { x: number; y: number } {
  const at = spot.value;
  const width = popover.panelRef.value?.offsetWidth ?? 0;
  const foot = window.innerHeight - 16 - cardHeight.value;
  if (phone.value) return { x: 16, y: foot };
  if (at?.mode === "pinned") return { x: window.innerWidth - 16 - width, y: foot };
  if (at?.at) return { x: at.at.left, y: at.at.top };
  if (at?.mode === "below" || at?.mode === "above") return { x: popover.position.value.left, y: popover.position.value.top };
  return { x: (window.innerWidth - width) / 2, y: (window.innerHeight - cardHeight.value) / 2 };
}

/** The card goes to its place: the first one out of the launcher, the others stretching on the way. */
async function settle(at: NonNullable<typeof spot.value>, from: { x: number; y: number } | null): Promise<void> {
  const mine = placing;
  glide.value = spot.value !== null;
  spot.value = at;
  await nextTick();
  const panel = popover.panelRef.value;
  if (mine !== placing || !panel) return;
  if (phase.value === "waiting") {
    if (!inSight(launcher)) {
      phase.value = "";
      return;
    }
    phase.value = "opening";
    runMorph({
      panel,
      trigger: launcher,
      direction: "open",
      preset: DIALOG_PRESET,
      onFinish: () => {
        if (phase.value === "opening") phase.value = "";
      },
    });
  } else if (from && canMorph()) stretch(panel, from, cornerOf());
}

/** The card flies back into the launcher, then leaves. */
async function fold(): Promise<void> {
  const mine = placing;
  await nextTick();
  if (mine !== placing) return;
  const panel = popover.panelRef.value;
  const done = () => {
    if (mine !== placing) return;
    held.value = null;
    spot.value = null;
  };
  if (!panel || !ghost.value || !inSight(launcher)) return done();
  land(panel);
  populateGhost(ghost.value, launcher);
  runMorph({ panel, trigger: launcher, ghost: ghost.value, direction: "close", preset: DIALOG_PRESET, onFinish: done });
}

let placing = 0;
watch(
  [engine.step, engine.target, phone],
  async ([step, target, isPhone]) => {
    const mine = ++placing;
    // Nothing follows the page while the step is replanned: the card waits where it is.
    popover.close();
    cover.value = null;
    if (!step) {
      spotlight.reset();
      if (phase.value === "closing") return fold();
      spot.value = null;
      return;
    }
    const panel = popover.panelRef.value;
    // A flight still in the air is dropped: the card is measured and moved as it is.
    if (spot.value && panel) {
      land(panel);
      phase.value = "";
    }
    const from = spot.value ? cornerOf() : null;
    await nextTick();
    if (mine !== placing) return;
    measureCard();
    if (!target) return settle({ mode: "center" }, from);
    popover.triggerRef.value = target;
    let place = planFor(target, isPhone, false);
    if (place.scroll !== 0) {
      await scrollPageBy(target, place.scroll);
      if (mine !== placing) return;
      place = planFor(target, isPhone, true);
    }
    cover.value = place.cover;
    if (place.mode === "below" || place.mode === "above") {
      mode.value = place.mode;
      popover.open();
      popover.measure();
    }
    await settle({ mode: place.mode, at: place.at }, from);
    spotlight.measure();
  },
  { flush: "post" },
);
watch(engine.step, async (step, before) => {
  if (!step) return;
  await nextTick();
  card.value?.focus();
  if (before && card.value && canMorph()) freshen(card.value);
});

/**
 * Every place is written as `top` and `left`: CSS glides between those, not
 * between them and `bottom`, `right` or a `transform`.
 */
const panelStyle = computed(() => {
  const at = spot.value;
  const foot = `calc(100% - ${cardHeight.value + 16}px)`;
  let style: Record<string, string> = {
    position: "fixed",
    top: `calc(50% - ${cardHeight.value / 2}px)`,
    left: `calc(50% - ${WIDTH} / 2)`,
    width: WIDTH,
  };
  if (phone.value) Object.assign(style, { top: foot, left: "16px", width: "calc(100vw - 32px)" });
  else if (at?.mode === "pinned") Object.assign(style, { top: foot, left: `calc(100% - 16px - ${WIDTH})` });
  else if (at?.at) Object.assign(style, { top: `${at.at.top}px`, left: `${at.at.left}px` });
  else if (at?.mode === "below" || at?.mode === "above") style = { ...popover.panelStyle.value, width: WIDTH };
  if (glide.value) style.transition = `top ${EASE}, left ${EASE}`;
  return { ...style, zIndex: CARD_Z };
});

/** What the card shows: the step that is up, or the last one while it folds back. */
const view = computed<TourCardSlot | null>(() => (engine.step.value ? slotProps.value : held.value));

const slotProps = computed<TourCardSlot>(() => ({
  step: engine.step.value!,
  index: engine.index.value,
  position: position.value,
  total: engine.total.value,
  last: position.value >= engine.total.value,
  titleId,
  labels: text.value,
  next: () => void advance(),
  back: previous,
  skip,
}));

/** The shade takes every click, so the target cannot be used mid tour (unless `blockTarget` is off, and then it takes none). */
function swallow(event: Event): void {
  if (!props.blockTarget) return;
  event.preventDefault();
  event.stopPropagation();
}

/** Tab and Shift+Tab go round the card's buttons, so the focus never leaves the dialog. */
function keepFocusIn(event: KeyboardEvent): void {
  const items = Array.from(card.value?.querySelectorAll<HTMLElement>("button:not([disabled]), a[href]") ?? []);
  if (items.length === 0) return;
  const first = items[0]!;
  const last = items.at(-1)!;
  const leaving = event.shiftKey ? document.activeElement === first || document.activeElement === card.value : document.activeElement === last;
  if (!leaving) return;
  event.preventDefault();
  (event.shiftKey ? last : first).focus();
}

function onKeydown(event: KeyboardEvent): void {
  if (!engine.step.value) return;
  if (event.key === "Tab") return keepFocusIn(event);
  // Enter on one of the card's buttons is that button's own click.
  const onControl = event.target instanceof Element && event.target.closest("button, a") !== null;
  const keys: Record<string, (() => unknown) | undefined> = { Escape: skip, ArrowRight: advance, ArrowLeft: previous, Enter: onControl ? undefined : advance };
  const act = keys[event.key];
  if (!act) return;
  event.preventDefault();
  event.stopPropagation();
  void act();
}

onMounted(() => {
  phoneQuery = window.matchMedia("(max-width: 639px)");
  syncPhone();
  phoneQuery.addEventListener("change", syncPhone);
  window.addEventListener("keydown", onKeydown, true);
  window.addEventListener("pointerdown", onWindowPointerDown, { capture: true, passive: true });
  if (props.open) void begin();
});
onBeforeUnmount(() => {
  phoneQuery?.removeEventListener("change", syncPhone);
  window.removeEventListener("keydown", onKeydown, true);
  window.removeEventListener("pointerdown", onWindowPointerDown, { capture: true });
  sizer?.disconnect();
  leaving = true;
  finish("closed");
});
</script>
