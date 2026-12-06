import { afterEach, describe, expect, it } from "vitest";
import { defineComponent, h, nextTick, ref, shallowRef } from "vue";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import Tour from "../../../../src/components/feedback/tour/Tour.vue";
import { useTourSpotlight } from "../../../../src/components/feedback/tour/useTourSpotlight";
import type { TourItem } from "../../../../src/interfaces/feedback/Tour.interface";

/**
 * The card and the cut can only glide when every step writes them the same
 * way: CSS transitions nothing between `transform` or `bottom` and `top`, nor
 * between two paths of different shape.
 */

let mounted: VueWrapper[] = [];

afterEach(() => {
  mounted.forEach((wrapper) => wrapper.unmount());
  mounted = [];
  document.body.innerHTML = "";
});

function box(left: number, top: number, width: number, height: number): HTMLElement {
  const element = document.createElement("div");
  element.getBoundingClientRect = () => ({ x: left, y: top, top, left, right: left + width, bottom: top + height, width, height, toJSON: () => ({}) }) as DOMRect;
  document.body.appendChild(element);
  return element;
}

async function settle() {
  for (let i = 0; i < 4; i++) {
    await flushPromises();
    await nextTick();
    await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
  }
}

const panel = () => document.querySelector<HTMLElement>("[data-tour-part='card']")!.closest<HTMLElement>(".modo-popover")!;
const press = async (key: string) => {
  window.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
  await settle();
};

async function walk() {
  const steps: TourItem[] = [
    { id: "welcome", title: "Welcome", body: "In the middle." },
    { id: "small", target: box(10, 10, 100, 30), title: "Small", body: "Below it." },
    { id: "huge", target: box(0, 0, 1000, 2000), title: "Huge", body: "Pinned." },
    { id: "end", title: "End", body: "In the middle again." },
  ];
  const wrapper = mount(Tour, { props: { open: true, steps }, attachTo: document.body });
  mounted.push(wrapper as VueWrapper);
  await settle();
}

describe("Tour motion", () => {
  it("places the card with top and left alone on every kind of step", async () => {
    await walk();
    for (let step = 0; step < 4; step++) {
      const style = panel().style;
      expect(style.position, `step ${step}`).toBe("fixed");
      expect(style.top, `step ${step}`).not.toBe("");
      expect(style.left, `step ${step}`).not.toBe("");
      expect([style.transform, style.right, style.bottom], `step ${step}`).toEqual(["", "", ""]);
      if (step < 3) await press("ArrowRight");
    }
  });

  it("does not glide into its first place, and glides between all the others", async () => {
    await walk();
    expect(panel().style.transition).toBe("");

    for (let step = 1; step < 4; step++) {
      await press("ArrowRight");
      expect(panel().style.transition, `into step ${step}`).toContain("top");
      expect(panel().style.transition, `into step ${step}`).toContain("left");
    }
  });

  it("gives the card the tour's own way in and out", async () => {
    await walk();
    expect(panel().classList.contains("modo-tour__panel")).toBe(true);
  });

  it("closes the cut to a point instead of dropping it, so it can glide both ways", async () => {
    const target = shallowRef<HTMLElement | null>(null);
    const cover = ref(null);
    let spotlight!: ReturnType<typeof useTourSpotlight>;
    mounted.push(mount(defineComponent({
      setup() {
        spotlight = useTourSpotlight(target, cover);
        return () => h("div");
      },
    })) as VueWrapper);
    const commands = () => spotlight.path.value.replace(/[^MHVAZ]/g, "");
    const closed = commands();

    target.value = box(100, 100, 100, 20);
    await nextTick();
    expect(commands()).toBe(closed);

    target.value = null;
    await nextTick();
    expect(commands()).toBe(closed);
    // Shut in the middle of where it was, with no ring.
    expect(spotlight.path.value).toContain("M149.99 109.99");
    expect(spotlight.ring.value).toBeNull();

    spotlight.reset();
    expect(spotlight.path.value).not.toContain("M149.99 109.99");
  });
});
