<script setup lang="ts">
/**
 * Plain text where each `kit:command` token is set in inline code that never
 * breaks across lines. The hyphen in `kit:add-locale` is a line-break
 * opportunity for the browser, so the token is wrapped in a nowrap span. The
 * nowrap is scoped to the token: it is shorter than any phone width, so it
 * cannot widen the page.
 */
import { computed } from "vue";

const props = defineProps<{ text: string }>();

const parts = computed(() =>
  props.text.split(/(kit:[a-z][a-z:-]*[a-z])/g).map((value, i) => ({ value, code: i % 2 === 1 })),
);
</script>

<template>
  <template v-for="(part, i) in parts" :key="i">
    <code v-if="part.code" class="kit-inline-code">{{ part.value }}</code>
    <template v-else>{{ part.value }}</template>
  </template>
</template>
