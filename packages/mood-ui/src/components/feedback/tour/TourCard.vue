<template>
  <div class="flex flex-col gap-3 p-4">
    <div class="flex items-center justify-between gap-3">
      <Typography :id="titleId" as="h2" variant="title" size="small" weight="semibold">{{ title }}</Typography>
      <!-- A folding card takes no more pointer events, so its tooltip would hang there until it lands. -->
      <Tooltip :content="labels.skip" placement="top-end" :open="quiet ? false : undefined">
        <Button
          variant="text"
          size="small"
          :icon="XMarkIcon"
          :aria-label="labels.skip"
          data-tour-part="skip"
          @click="emit('skip')"
        />
      </Tooltip>
    </div>
    <Typography variant="body" size="small" color="muted">{{ body }}</Typography>
    <div class="flex items-center justify-between gap-3">
      <Typography as="span" variant="caption" color="muted" data-tour-part="progress">{{ progress }}</Typography>
      <div class="flex items-center gap-2">
        <Button
          v-if="current > 1"
          :label="labels.back"
          variant="outline"
          size="small"
          data-tour-part="back"
          @click="emit('back')"
        />
        <Button
          :label="last ? labels.done : labels.next"
          color="primary"
          size="small"
          data-tour-part="next"
          @click="emit('next')"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { XMarkIcon } from "@heroicons/vue/24/outline";
import { interpolate } from "../../../config/ModoLocale";
import type { TourLabels } from "../../../interfaces/feedback/Tour.interface";
import Button from "../../forms/Button.vue";
import Typography from "../../data-display/Typography.vue";
import Tooltip from "../Tooltip.vue";

/**
 * The default card of a Tour: the title (which names the dialog), the body, "2 of 5", and two actions, Back (from the second step) and
 * Next ("Done" on the last), as a dialog has at most; skipping is the close icon.
 */
const props = withDefaults(defineProps<{
  titleId: string;
  title: string;
  body: string;
  current: number;
  total: number;
  last: boolean;
  labels: TourLabels;
  /** The card is on its way out. */
  quiet?: boolean;
}>(), { quiet: false });
const emit = defineEmits<{ back: []; next: []; skip: [] }>();
const progress = computed(() => interpolate(props.labels.progress, { current: props.current, total: props.total }));
</script>
