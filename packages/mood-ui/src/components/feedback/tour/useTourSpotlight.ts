import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch, type Ref } from "vue";
import { useResolvedRadius } from "../../../composables/useModoConfig";
import { holeAround, radiusOf, ringPath, spotlightPath, type Viewport } from "./tourShape";

/**
 * The tour's shade over the screen, the target cut out at the provider's corners; it follows scrolls, resizes and the target's size.
 * `cover` (the corner a pinned card holds) is what the cut does not take: only the part of the target the card sits over goes dark.
 */
export function useTourSpotlight(target: Ref<HTMLElement | null>, cover: Ref<{ left: number; top: number } | null> = ref(null)) {
  const radius = useResolvedRadius(() => undefined);
  const viewport = ref<Viewport>({ width: 0, height: 0 });
  const box = shallowRef<DOMRect | null>(null);
  let observer: ResizeObserver | null = null;

  function measure(): void {
    if (typeof window === "undefined") return;
    viewport.value = { width: window.innerWidth, height: window.innerHeight };
    box.value = target.value ? target.value.getBoundingClientRect() : null;
  }

  watch(
    target,
    (element) => {
      observer?.disconnect();
      observer = element && typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
      if (element) observer?.observe(element);
      measure();
    },
    { immediate: true, flush: "post" },
  );

  onMounted(() => {
    window.addEventListener("scroll", measure, true);
    window.addEventListener("resize", measure);
  });
  onBeforeUnmount(() => {
    window.removeEventListener("scroll", measure, true);
    window.removeEventListener("resize", measure);
    observer?.disconnect();
  });

  /** The cut around the target (null with none): the shade's path and the ring that outlines it follow the same box. */
  const hole = computed(() => (box.value ? holeAround(box.value, radiusOf(radius.value), viewport.value, cover.value) : null));
  const path = computed(() => spotlightPath(viewport.value, hole.value));
  /** The ring that outlines the cut: its stroke (2px) lies inside it. */
  const ring = computed(() => ringPath(hole.value, 1));
  watch(cover, measure);
  return { path, hole, ring, measure };
}
