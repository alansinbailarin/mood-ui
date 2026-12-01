<script setup lang="ts">
/**
 * The picture of a kit landing card, the way the kit's own landing shows its product: a pattern ground and, rising from
 * the bottom edge, a frame with a real capture of the feature (`public/kit/features/<id>.jpg`, `<id>.es.jpg` in Spanish).
 * A card listed in KIT_FEATURE_VIDEOS plays its silent loop over the picture once it scrolls near the screen, and pauses
 * when it leaves; nothing plays for anyone who asks for less motion. The picture carries the description; the clip is
 * the same thing moving, so it is hidden from assistive technology.
 */
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { KIT_FEATURE_VIDEOS, type KitCard } from "~/utils/kit-config";

const props = defineProps<{ card: KitCard; alt: string }>();

/**
 * How the frame sits from md up. A wide card keeps it to a readable width while it is stacked, and fills its column beside
 * the words. A small card shares its row with a large one, whose picture sets the row's height: its frame takes that whole
 * height and runs off the right edge, so the capture is shown as large as the large card's, cut on the right.
 */
const FRAME = {
  wide: "md:max-w-3xl lg:max-w-none",
  large: "",
  small: "md:absolute md:top-10 md:bottom-0 md:left-8 md:mx-0 md:aspect-[8/5] md:w-auto md:max-w-none",
} as const;

const { locale } = useI18n();
const shape = useKitShape();

const base = computed(() => `/kit/features/${props.card.id}${locale.value === "es" && !props.card.englishOnly ? ".es" : ""}`);
const hasClip = computed(() => KIT_FEATURE_VIDEOS.includes(props.card.id));

const root = ref<HTMLElement | null>(null);
const clip = ref<HTMLVideoElement | null>(null);
const playing = ref(false);
let watcher: IntersectionObserver | null = null;

onMounted(() => {
  if (!hasClip.value || !root.value || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  watcher = new IntersectionObserver(
    ([entry]) => {
      if (!entry) return;
      if (entry.isIntersecting) {
        playing.value = true;
        clip.value?.play().catch(() => {});
      } else {
        clip.value?.pause();
      }
    },
    { rootMargin: "200px 0px" },
  );
  watcher.observe(root.value);
});
onBeforeUnmount(() => watcher?.disconnect());
</script>

<template>
  <div ref="root" class="relative isolate flex h-full flex-col justify-end overflow-hidden px-5 pt-8 sm:px-8 sm:pt-10">
    <div aria-hidden="true" :class="['kit-ground pointer-events-none absolute inset-0 -z-10', `kit-ground--${card.ground}`]" />
    <div :class="['mx-auto w-full border border-b-0 border-border bg-background/70 p-1.5 pb-0 sm:p-2 sm:pb-0', shape.panelTop.value, FRAME[card.size]]">
      <div :class="['relative aspect-[16/10] overflow-hidden border border-b-0 border-border bg-background', shape.innerTop.value]">
        <img :src="`${base}.jpg`" :alt="alt" width="1600" height="1000" loading="lazy" decoding="async" class="block size-full object-cover object-top">
        <video
          v-if="playing"
          ref="clip"
          class="absolute inset-0 size-full object-cover object-top"
          :poster="`${base}.jpg`"
          autoplay
          muted
          loop
          playsinline
          preload="metadata"
          aria-hidden="true"
        >
          <source :src="`${base}.webm`" type="video/webm">
          <source :src="`${base}.mp4`" type="video/mp4">
        </video>
      </div>
    </div>
    <div aria-hidden="true" class="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-background to-transparent" />
  </div>
</template>
