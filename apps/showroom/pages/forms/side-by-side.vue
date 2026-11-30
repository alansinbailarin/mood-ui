<script setup lang="ts">
/**
 * "Form controls side by side": every control that looks like a field, in one
 * grid, so a border, hover or radius that drifts from the rest is visible at a
 * glance. Not linked from the sidebar (a visual-regression bench, not a doc).
 *
 * Query: ?theme=light|dark  &radius=none|small|medium|large|full
 *        &state=default|invalid|disabled  &open=select|combobox|multiselect|phone|date
 */
import { ref, computed, onMounted } from "vue";
import {
  ModoProvider, Input, Select, Combobox, MultiSelect, Textarea, NumberInput,
  SearchInput, PasswordInput, FileInput, DateField, DateRangeField, DateTimeField,
  TagInput, PhoneInput, MorphSelect, ColorPicker, OTPInput, MenuButton, Button,
} from "mood-ui";
import type { ModoRadius, ModoTheme } from "mood-ui";

definePageMeta({ layout: false });
useHead({ title: "Form controls side by side", meta: [{ name: "robots", content: "noindex" }] });

const route = useRoute();
const theme = computed<ModoTheme>(() => (route.query.theme === "dark" ? "dark" : "light"));
const radius = computed<ModoRadius>(() => (route.query.radius as ModoRadius) || "medium");
const state = computed(() => String(route.query.state || "default"));
const invalid = computed(() => state.value === "invalid");
const disabled = computed(() => state.value === "disabled");

const options = [
  { label: "Tijuana", value: "tj" },
  { label: "Ensenada", value: "en" },
  { label: "Mexicali", value: "mx" },
];
const text = ref("Value");
const one = ref<string | number | null>("tj");
const oneStr = ref<string>("tj");
const many = ref<(string | number)[]>(["tj", "en"]);
const num = ref(12);
const tags = ref(["one", "two"]);
const color = ref("#6366f1");
const date = ref<any>(null);
const range = ref<any>(null);
const dt = ref<any>(null);
const phone = ref("");
const files = ref<any[]>([]);
const otp = ref("12");

// Open one panel on load so its border can be compared with its field.
const open = computed(() => String(route.query.open || ""));
onMounted(() => {
  if (!open.value) return;
  setTimeout(() => {
    const el = document.querySelector<HTMLElement>(`[data-sbs="${open.value}"] [role="combobox"], [data-sbs="${open.value}"] button, [data-sbs="${open.value}"] input`);
    el?.click();
  }, 400);
});

const boxWidth = computed(() => (route.query.w ? `${Number(route.query.w)}px` : undefined));
const sizeQ = computed(() => (route.query.size as any) || undefined);
const err = computed(() => (invalid.value ? "Required" : undefined));
</script>

<template>
  <ModoProvider scoped :theme="theme" :radius="radius" class="min-h-screen bg-background text-foreground p-4 sm:p-8" :style="{ maxWidth: boxWidth, overflowX: 'hidden' }">
    <h1 class="text-lg font-semibold mb-1">Form controls side by side</h1>
    <p class="text-sm text-muted-foreground mb-6">
      theme={{ theme }} radius={{ radius }} state={{ state }}
    </p>

    <div class="grid gap-4 grid-cols-1 md:grid-cols-2 xl:grid-cols-3 max-w-6xl" data-testid="sbs-grid">
      <Input v-model="text" label="Input" full-width :error-text="err" :disabled="disabled" />
      <div data-sbs="select"><Select v-model="one" :options="options" label="Select" full-width :error-text="err" :disabled="disabled" /></div>
      <div data-sbs="combobox"><Combobox v-model="oneStr" :options="options" label="Combobox" full-width :error-text="err" :disabled="disabled" /></div>
      <div data-sbs="multiselect"><MultiSelect v-model="many" :options="options" label="MultiSelect" full-width :error-text="err" :disabled="disabled" /></div>
      <div data-sbs="morph">
        <MorphSelect v-model="oneStr" :options="options" label="MorphSelect" full-width :error-text="err" :disabled="disabled">
          <MorphSelect.Trigger placeholder="Choose" />
          <MorphSelect.Content />
        </MorphSelect>
      </div>
      <NumberInput v-model="num" label="NumberInput" full-width :error-text="err" :disabled="disabled" />
      <SearchInput v-model="text" label="SearchInput" full-width :error-text="err" :disabled="disabled" />
      <PasswordInput v-model="text" label="PasswordInput" full-width :error-text="err" :disabled="disabled" />
      <div data-sbs="date"><DateField v-model="date" label="DateField" full-width :error-text="err" :disabled="disabled" /></div>
      <DateRangeField v-model="range" label="DateRangeField" full-width :error-text="err" :disabled="disabled" />
      <DateTimeField v-model="dt" label="DateTimeField" full-width :error-text="err" :disabled="disabled" />
      <TagInput v-model="tags" label="TagInput" full-width :error-text="err" :disabled="disabled" />
      <div data-sbs="phone"><PhoneInput v-model="phone" label="PhoneInput" full-width :error-text="err" :disabled="disabled" /></div>
      <ColorPicker v-model="color" label="ColorPicker" full-width :error-text="err" :disabled="disabled" />
      <OTPInput v-model="otp" label="OTPInput" :length="4" :error-text="err" :disabled="disabled" />
      <Textarea v-model="text" label="Textarea" full-width :rows="3" :error-text="err" :disabled="disabled" />
      <Input v-model="text" label="Input (height ref)" full-width :size="sizeQ" />
      <FileInput v-model="files" label="FileInput (inline)" :size="sizeQ" full-width :error-text="err" :disabled="disabled" />
      <FileInput v-model="files" label="FileInput (area)" dropzone-variant="area" full-width :error-text="err" :disabled="disabled" />
      <FileInput v-model="files" label="FileInput (area, dashed)" dropzone-variant="area" dashed full-width :error-text="err" :disabled="disabled" />
      <div class="flex flex-col gap-1.5">
        <span class="text-caption font-medium">Button outline / MenuButton</span>
        <div class="flex gap-2">
          <Button variant="outline" :disabled="disabled">Outline</Button>
          <MenuButton :items="[{ label: 'One', id: 1 }]" :disabled="disabled">Menu</MenuButton>
        </div>
      </div>
    </div>
  </ModoProvider>
</template>
