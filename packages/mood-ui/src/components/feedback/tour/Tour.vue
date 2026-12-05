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
        <svg v-if="spotlight.ring.value" class="modo-tour__ring-svg" data-tour-part="ring" aria-hidden="true">
          <path class="modo-tour__ring" :d="spotlight.ring.value" fill="none" />
        </svg>
      </div>
    </Transition>
    <p class="modo-tour__announcer" aria-live="polite" data-tour-part="announcer">{{ announcement }}</p>
  </Teleport>
  <PopoverPanel :open="engine.step.value !== null" role="presentation" :style="panelStyle" @update:panel-ref="(element) => (popover.panelRef.value = element)">
    <div
      ref="card"
      role="dialog"
      aria-modal="true"
      :aria-labelledby="titleId"
      tabindex="-1"
      class="modo-tour__card"
      data-tour-part="card"
      data-modo-overlay-ignore=""
    >
      <template v-if="engine.step.value">
        <slot name="card" v-bind="slotProps">
          <TourCard
            :title-id="titleId"
            :title="engine.step.value.title"
            :body="engine.step.value.body"
            :current="position"
            :total="engine.total.value"
            :last="position >= engine.total.value"
            :labels="text"
            @back="previous"
            @next="advance"
            @skip="skip"
          />
        </slot>
      </template>
    </div>
  </PopoverPanel>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from "vue";
import { useModoLocale } from "../../../composables/useModoConfig";
import { usePopover, type PopoverPlacement } from "../../../composables/usePopover";
import { interpolate } from "../../../config/ModoLocale";
import type { Tour, TourCardSlot, TourEnd, TourEndReason, TourItem, TourLabels } from "../../../interfaces/feedback/Tour.interface";
import PopoverPanel from "../../layout/PopoverPanel.vue";
import TourCard from "./TourCard.vue";
import { findTourTarget, TOUR_ANCHOR_TIMEOUT, waitForTourTarget } from "./tourAnchor";
import { type Place, placeStep, scrollPageBy } from "./tourPlace";
import { useTourSpotlight } from "./useTourSpotlight";
import { useTourSteps } from "./useTourSteps";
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

/** Where the card sits (placeStep), and the corner the cut leaves to a card pinned over the target. */
const mode = ref<Place["mode"]>("below");
const cover = ref<Place["cover"]>(null);
const side = ref<{ top: number; left: number } | null>(null);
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
const EASE = "var(--modo-tour-duration, 280ms) cubic-bezier(0.22, 1, 0.36, 1)";
/** The card sits 50 above the shade, whatever `--modo-tour-z` is. */
const CARD_Z = "calc(var(--modo-tour-z, 1250) + 50)";

let returnFocus: Element | null = null;

/** Ends the tour: what the app hears is `end`, then `update:open`; the focus goes back where it was. */
function finish(reason: TourEndReason): void {
  const result = engine.stop();
  if (!result) return;
  const back = returnFocus;
  returnFocus = null;
  emit("end", { reason, ...result });
  emit("update:open", false);
  if (back instanceof HTMLElement && back.isConnected) back.focus();
}

async function begin(): Promise<void> {
  returnFocus = document.activeElement;
  const result = await engine.start();
  if (result === "nothing") {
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

let placing = 0;
watch(
  [engine.target, phone],
  async ([target, isPhone]) => {
    const mine = ++placing;
    popover.triggerRef.value = target;
    mode.value = "below";
    cover.value = null;
    side.value = null;
    if (!target) return popover.close();
    if (!isPhone) popover.open();
    await nextTick();
    let place = planFor(target, isPhone, false);
    if (place.scroll !== 0) {
      await scrollPageBy(target, place.scroll);
      if (mine !== placing) return;
      place = planFor(target, isPhone, true);
    }
    mode.value = place.mode;
    cover.value = place.cover;
    side.value = place.at ?? null;
    if (place.mode === "below" || place.mode === "above") {
      await nextTick();
      popover.measure();
    } else popover.close();
    spotlight.measure();
  },
  { flush: "post" },
);
watch(engine.step, async (step) => {
  if (!step) return;
  await nextTick();
  card.value?.focus();
});

const panelStyle = computed(() => {
  const style: Record<string, string> = { zIndex: CARD_Z };
  if (phone.value) return Object.assign(style, { position: "fixed", left: "16px", right: "16px", bottom: "16px" });
  if (engine.target.value && side.value) return Object.assign(style, { position: "fixed", top: `${side.value.top}px`, left: `${side.value.left}px`, width: WIDTH, transition: `top ${EASE}, left ${EASE}` });
  if (engine.target.value && mode.value === "pinned") return Object.assign(style, { position: "fixed", right: "16px", bottom: "16px", width: WIDTH });
  if (!engine.target.value) return Object.assign(style, { position: "fixed", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: WIDTH });
  return { ...popover.panelStyle.value, zIndex: CARD_Z, width: WIDTH, transition: `top ${EASE}, left ${EASE}` };
});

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
  if (props.open) void begin();
});
onBeforeUnmount(() => {
  phoneQuery?.removeEventListener("change", syncPhone);
  window.removeEventListener("keydown", onKeydown, true);
  finish("closed");
});
</script>
