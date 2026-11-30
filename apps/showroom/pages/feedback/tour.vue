<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { Button, Tour, Typography, type TourEnd, type TourItem } from "mood-ui";
import ComponentDoc from "~/components/ComponentDoc.vue";
import ComponentPreview from "~/components/ComponentPreview.vue";
import CodePreview from "~/components/CodePreview.vue";
import A11yDoc from "~/components/A11yDoc.vue";
import type { A11yKeyboardRow, A11yAriaRow } from "~/components/A11yDoc.vue";
import type { PropDoc, EmitDoc, SlotDoc } from "~/types/component-doc";

const { t } = useI18n();
const p = (key: string) => t(`pages.feedback.tour.${key}`);

// ── Overview: three targets in the preview ───────────────────────────────────
const demoOpen = ref(false);
const demoSteps = computed<TourItem[]>(() => [
  { id: "welcome", title: p("demo.welcome.title"), body: p("demo.welcome.body") },
  { id: "one", target: "[data-tour-demo='one']", title: p("demo.one.title"), body: p("demo.one.body") },
  { id: "two", target: "[data-tour-demo='two']", placement: "bottom-end", title: p("demo.two.title"), body: p("demo.two.body") },
]);

// ── Example: over the page itself ────────────────────────────────────────────
const pageOpen = ref(false);
const pageSteps = computed<TourItem[]>(() => [
  { id: "title", target: "h1", title: p("examples.page.title1"), body: p("examples.page.body1") },
  { id: "start", target: "[data-tour-demo='page-start']", title: p("examples.page.title2"), body: p("examples.page.body2") },
  { id: "end", title: p("examples.page.title3"), body: p("examples.page.body3") },
]);

/** The docs header is fixed: the tour keeps cards and scrolled targets below it. */
function docsChrome() {
  const bar = document.querySelector("header");
  return { top: bar?.getBoundingClientRect().bottom ?? 0, left: 0, bar };
}

// ── Example: your own card ───────────────────────────────────────────────────
const cardOpen = ref(false);
const cardSteps = computed<TourItem[]>(() => [
  { id: "a", target: "[data-tour-demo='card-start']", title: p("examples.card.title1"), body: p("examples.card.body1") },
  { id: "b", title: p("examples.card.title2"), body: p("examples.card.body2") },
]);

// ── Example: remember what was seen (the app's policy, not the component's) ──
const SEEN_KEY = "showroom.tour.seen";
const seenOpen = ref(false);
const seen = ref(false);
const seenSteps = computed<TourItem[]>(() => [
  { id: "a", title: p("examples.seen.title1"), body: p("examples.seen.body1") },
  { id: "b", title: p("examples.seen.title2"), body: p("examples.seen.body2") },
]);
onMounted(() => {
  try {
    seen.value = localStorage.getItem(SEEN_KEY) === "1";
  } catch {
    seen.value = false;
  }
});
function onSeenEnd(end: TourEnd) {
  if (end.shown === 0) return;
  seen.value = true;
  try {
    localStorage.setItem(SEEN_KEY, "1");
  } catch {
    // Private mode: the tour just shows again next time.
  }
}
function forget() {
  seen.value = false;
  try {
    localStorage.removeItem(SEEN_KEY);
  } catch {
    // Nothing to forget.
  }
}

const overviewCode = `<script setup lang="ts">
import { ref } from 'vue';
import { Tour, Button } from 'mood-ui';
import type { TourItem } from 'mood-ui';

const open = ref(false);
const steps: TourItem[] = [
  { id: 'welcome', title: 'Welcome', body: 'A card in the middle of the screen.' },
  { id: 'one', target: '[data-tour-demo="one"]', title: 'A target', body: 'The page dims around it.' },
];
<\/script>

<template>
  <Button @click="open = true">Start the tour</Button>
  <span data-tour-demo="one">A target</span>
  <Tour v-model:open="open" :steps="steps" />
</template>`;

const pageCode = `<script setup lang="ts">
import { ref } from 'vue';
import { Tour } from 'mood-ui';

const open = ref(false);
// A string target is a CSS selector; an element or a getter works too.
// chrome tells the tour how much room a fixed header takes.
const chrome = () => {
  const bar = document.querySelector('header');
  return { top: bar?.getBoundingClientRect().bottom ?? 0, left: 0, bar };
};
const steps = [
  { id: 'title', target: 'h1', title: 'The page title', body: 'Any element of the page can be a target.' },
  { id: 'end', title: 'That is it', body: 'A step with no target is a card in the middle.' },
];
<\/script>

<template>
  <Tour v-model:open="open" :steps="steps" :chrome="chrome" />
</template>`;

const cardCode = `<template>
  <Tour v-model:open="open" :steps="steps">
    <template #card="{ step, position, total, last, titleId, next, back, skip }">
      <div class="flex flex-col gap-3 p-4">
        <Typography :id="titleId" as="h2" variant="title" size="small">{{ step.title }}</Typography>
        <Typography variant="body" size="small" color="muted">{{ step.body }}</Typography>
        <div class="flex items-center justify-between">
          <Button variant="text" size="small" label="Skip" @click="skip" />
          <Button size="small" color="primary" :label="last ? 'Finish' : 'Next'" @click="last ? skip() : next()" />
        </div>
      </div>
    </template>
  </Tour>
</template>`;

const seenCode = `<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { Tour } from 'mood-ui';
import type { TourEnd } from 'mood-ui';

const KEY = 'seen.tour.welcome';
const open = ref(false);

// The component starts nothing by itself: when to show a tour is your policy.
onMounted(() => {
  if (localStorage.getItem(KEY) !== '1') open.value = true;
});

function onEnd(end: TourEnd) {
  // shown is how many steps were on screen: 0 means it never really began.
  if (end.shown > 0) localStorage.setItem(KEY, '1');
}
<\/script>

<template>
  <Tour v-model:open="open" :steps="steps" @end="onEnd" />
</template>`;

const typesCode = `export type TourTarget = string | HTMLElement | (() => HTMLElement | null);

export interface TourItem {
  id: string;
  target?: TourTarget;
  title: string;
  body: string;
  placement?: PopoverPlacement;
  when?: () => boolean;
  before?: () => void | Promise<void>;
}

export interface TourLabels {
  next: string;
  back: string;
  done: string;
  skip: string;
  progress: string; // "{current} of {total}"
  announce: string; // "Step {current} of {total}: {title}"
}

export type TourEnd = { reason: 'done' | 'skip' | 'closed'; shown: number; lastId: string | null };

export interface TourChrome {
  top: number;
  left: number;
  bar?: Element | null;
}`;

// ── API tables ───────────────────────────────────────────────────────────────
const propsList = computed<PropDoc[]>(() => [
  { name: "open / v-model:open", type: "boolean", default: "false", description: p("props.open") },
  { name: "index / v-model:index", type: "number", default: "0", description: p("props.index") },
  { name: "steps", type: "TourItem[]", required: true, description: p("props.steps") },
  { name: "labels", type: "Partial<TourLabels>", description: p("props.labels") },
  { name: "resolveTarget", type: "(target: string, step: TourItem) => HTMLElement | null", description: p("props.resolveTarget") },
  { name: "chrome", type: "() => { top: number; left: number; bar?: Element | null }", default: "{ top: 0, left: 0 }", description: p("props.chrome") },
  { name: "blockTarget", type: "boolean", default: "true", description: p("props.blockTarget") },
  { name: "anchorTimeout", type: "number", default: "1500", description: p("props.anchorTimeout") },
]);

const emitsList = computed<EmitDoc[]>(() => [
  { name: "update:open", payload: "boolean", description: p("emits.updateOpen") },
  { name: "update:index", payload: "number", description: p("emits.updateIndex") },
  { name: "step", payload: "(index: number, id: string, total: number)", description: p("emits.step") },
  { name: "end", payload: "TourEnd", description: p("emits.end") },
]);

const slotsList = computed<SlotDoc[]>(() => [
  { name: "card", bindings: "{ step, index, position, total, last, titleId, labels, next, back, skip }", description: p("slots.card") },
]);

// ── A11y ─────────────────────────────────────────────────────────────────────
const a11yKeyboard = computed<A11yKeyboardRow[]>(() => [
  { keys: ["Esc"], action: p("a11y.kbEsc") },
  { keys: ["→", "Enter"], action: p("a11y.kbNext") },
  { keys: ["←"], action: p("a11y.kbBack") },
  { keys: ["Tab", "Shift+Tab"], action: p("a11y.kbTab") },
]);

const a11yAria = computed<A11yAriaRow[]>(() => [
  { attribute: 'role="dialog" aria-modal="true"', value: "card", desc: p("a11y.ariaDialog") },
  { attribute: "aria-labelledby", value: "titleId", desc: p("a11y.ariaLabelledby") },
  { attribute: 'aria-live="polite"', value: "announcer", desc: p("a11y.ariaLive") },
]);

const a11yFocus = computed<string[]>(() => [
  p("a11y.focusMove"),
  p("a11y.focusRestore"),
  p("a11y.reducedMotion"),
]);
</script>

<template>
  <ComponentDoc
    :title="p('title')"
    :category="p('category')"
    :description="p('description')"
    import-path="import { Tour } from 'mood-ui'"
    :props-list="propsList"
    :emits-list="emitsList"
    :slots-list="slotsList"
  >
    <template #overview>
      <ComponentPreview :code="overviewCode" min-height="220px">
        <div class="flex flex-wrap items-center gap-3">
          <Button @click="demoOpen = true">{{ p("demo.start") }}</Button>
          <span data-tour-demo="one" class="rounded-md border border-border px-3 py-2 text-sm">{{ p("demo.one.label") }}</span>
          <span data-tour-demo="two" class="rounded-md border border-border px-3 py-2 text-sm">{{ p("demo.two.label") }}</span>
        </div>
        <Tour v-model:open="demoOpen" :steps="demoSteps" />
      </ComponentPreview>
    </template>

    <template #examples>
      <ComponentPreview
        :title="p('examples.page.title')"
        :description="p('examples.page.desc')"
        :code="pageCode"
        min-height="140px"
      >
        <Button data-tour-demo="page-start" variant="outline" @click="pageOpen = true">{{ p("examples.page.start") }}</Button>
        <Tour v-model:open="pageOpen" :steps="pageSteps" :chrome="docsChrome" />
      </ComponentPreview>

      <ComponentPreview
        :title="p('examples.card.title')"
        :description="p('examples.card.desc')"
        :code="cardCode"
        min-height="140px"
      >
        <Button data-tour-demo="card-start" variant="outline" @click="cardOpen = true">{{ p("examples.card.start") }}</Button>
        <Tour v-model:open="cardOpen" :steps="cardSteps">
          <template #card="{ step, position, total, last, titleId, next, skip }">
            <div class="flex flex-col gap-3 p-4">
              <Typography :id="titleId" as="h2" variant="title" size="small" weight="semibold">{{ step.title }}</Typography>
              <Typography variant="body" size="small" color="muted">{{ step.body }}</Typography>
              <div class="flex items-center justify-between gap-3">
                <Typography as="span" variant="caption" color="muted">{{ position }} / {{ total }}</Typography>
                <div class="flex items-center gap-2">
                  <Button variant="text" size="small" :label="p('examples.card.skip')" @click="skip" />
                  <Button size="small" color="primary" :label="last ? p('examples.card.finish') : p('examples.card.next')" @click="last ? skip() : next()" />
                </div>
              </div>
            </div>
          </template>
        </Tour>
      </ComponentPreview>

      <ComponentPreview
        :title="p('examples.seen.title')"
        :description="p('examples.seen.desc')"
        :code="seenCode"
        min-height="140px"
      >
        <Button variant="outline" @click="seenOpen = true">{{ p("examples.seen.start") }}</Button>
        <Button variant="text" :disabled="!seen" @click="forget">{{ p("examples.seen.forget") }}</Button>
        <Typography as="span" variant="caption" color="muted">{{ seen ? p("examples.seen.yes") : p("examples.seen.no") }}</Typography>
        <Tour v-model:open="seenOpen" :steps="seenSteps" @end="onSeenEnd" />
      </ComponentPreview>
    </template>

    <template #a11y>
      <A11yDoc :keyboard-rows="a11yKeyboard" :aria-rows="a11yAria" :focus-notes="a11yFocus" />
    </template>

    <template #extra>
      <Typography variant="heading" size="large" weight="medium" as="h2">
        {{ p("types.title") }}
      </Typography>
      <Typography variant="body" size="small" class="text-muted-foreground">
        {{ p("types.desc") }}
      </Typography>
      <CodePreview :code="typesCode" lang="ts" code-only />
    </template>
  </ComponentDoc>
</template>
