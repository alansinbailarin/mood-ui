import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import Tour from "../../../../src/components/feedback/tour/Tour.vue";
import type { TourEnd, TourItem } from "../../../../src/interfaces/feedback/Tour.interface";

/**
 * The card is born from the control that started the tour and folds back into
 * it. happy-dom has no Web Animations: `animate` is stubbed and finished by hand.
 */

interface Flight {
  element: Element;
  keyframes: Keyframe[];
  onfinish: (() => void) | null;
  cancel: () => void;
}

let flights: Flight[] = [];
let mounted: VueWrapper[] = [];

beforeEach(() => {
  flights = [];
  Element.prototype.animate = function (this: Element, keyframes: Keyframe[]) {
    const flight: Flight = { element: this, keyframes, onfinish: null, cancel: () => {} };
    flights.push(flight);
    return flight as unknown as Animation;
  } as unknown as Element["animate"];
});

afterEach(() => {
  delete (Element.prototype as { animate?: unknown }).animate;
  mounted.forEach((wrapper) => wrapper.unmount());
  mounted = [];
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

const rect = (left: number, top: number, width: number, height: number) => () =>
  ({ x: left, y: top, top, left, right: left + width, bottom: top + height, width, height, toJSON: () => ({}) }) as DOMRect;

async function settle() {
  for (let i = 0; i < 4; i++) {
    await flushPromises();
    await nextTick();
    await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
  }
}

const part = (name: string) => document.querySelector<HTMLElement>(`[data-tour-part='${name}']`);
const panel = () => part("card")!.closest<HTMLElement>(".modo-popover")!;
/** The morphs run on the panel with a transform; the travel between steps with `scale`. */
const morphs = () => flights.filter((flight) => flight.keyframes.some((frame) => "transform" in frame) && flight.element.classList.contains("modo-popover"));
const travels = () => flights.filter((flight) => flight.keyframes.some((frame) => "scale" in frame));

const steps: TourItem[] = [
  { id: "welcome", title: "Welcome", body: "In the middle." },
  { id: "far", target: "[data-far]", title: "Far", body: "Below it." },
];

async function start({ focus = true, press = false } = {}) {
  const far = document.createElement("div");
  far.dataset.far = "";
  far.getBoundingClientRect = rect(700, 500, 100, 30);
  const launcher = document.createElement("button");
  launcher.textContent = "Help";
  launcher.getBoundingClientRect = rect(20, 20, 80, 32);
  document.body.append(far, launcher);

  const open = ref(false);
  const ends: TourEnd[] = [];
  mounted.push(mount(defineComponent({
    setup: () => () => h(Tour, { open: open.value, steps, "onUpdate:open": (value: boolean) => (open.value = value), onEnd: (end: TourEnd) => ends.push(end) }),
  }), { attachTo: document.body }) as VueWrapper);
  if (focus) launcher.focus();
  if (press) launcher.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  open.value = true;
  await settle();
  return { open, ends, launcher };
}

const press = async (key: string) => {
  window.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
  await settle();
};

describe("Tour morph", () => {
  it("is born from the control that started it", async () => {
    await start();

    expect(morphs()).toHaveLength(1);
    expect(morphs()[0]!.element).toBe(panel());
    expect(panel().classList.contains("modo-tour__panel--opening")).toBe(true);

    morphs()[0]!.onfinish!();
    await settle();
    expect(panel().classList.contains("modo-tour__panel--opening")).toBe(false);
  });

  it("takes the button just pressed when the click did not focus it", async () => {
    await start({ focus: false, press: true });
    expect(morphs()).toHaveLength(1);
  });

  it("appears as before when nothing started it", async () => {
    await start({ focus: false });
    expect(morphs()).toHaveLength(0);
    expect(panel().className).not.toContain("modo-tour__panel--");
  });

  it("stretches while it travels to another step", async () => {
    await start();
    morphs()[0]!.onfinish!();
    expect(travels()).toHaveLength(0);

    await press("ArrowRight");

    expect(travels()).toHaveLength(1);
    expect(travels()[0]!.element).toBe(panel());
  });

  it("folds back into that control, keeping the last card until it lands", async () => {
    const { ends, open } = await start();
    morphs()[0]!.onfinish!();

    await press("Escape");

    expect(open.value).toBe(false);
    expect(ends.map((end) => end.reason)).toEqual(["skip"]);
    expect(morphs()).toHaveLength(2);
    expect(panel().classList.contains("modo-tour__panel--closing")).toBe(true);
    expect(part("card")!.textContent).toContain("Welcome");
    expect(part("card")!.hasAttribute("inert")).toBe(true);
    expect(panel().querySelector(".modo-morph-ghost__inner")?.textContent).toBe("Help");
    expect(part("shade")).toBeNull();

    morphs()[1]!.onfinish!();
    await settle();
    expect(part("card")).toBeNull();
  });

  it("takes the close button's tooltip down as it folds", async () => {
    await start();
    morphs()[0]!.onfinish!();
    const tip = () => [...document.querySelectorAll("[role='tooltip']")].filter((el) => el.textContent?.includes("Skip"));
    part("skip")!.parentElement!.dispatchEvent(new MouseEvent("mouseenter"));
    await new Promise((resolve) => setTimeout(resolve, 260));
    await settle();
    expect(tip()).toHaveLength(1);

    await press("Escape");

    expect(part("card")).not.toBeNull();
    expect(tip()).toHaveLength(0);
  });

  it("leaves without folding when that control is gone", async () => {
    const { launcher } = await start();
    morphs()[0]!.onfinish!();
    launcher.remove();

    await press("Escape");

    expect(morphs()).toHaveLength(1);
    expect(part("card")).toBeNull();
  });

  it("starts over cleanly when reopened while folding", async () => {
    const { open, launcher } = await start();
    morphs()[0]!.onfinish!();
    await press("Escape");
    const folding = morphs()[1]!;

    launcher.focus();
    open.value = true;
    await settle();
    folding.onfinish!();
    await settle();

    expect(part("card")!.textContent).toContain("Welcome");
    expect(part("card")!.hasAttribute("inert")).toBe(false);
    expect(document.querySelectorAll("[data-tour-part='card']")).toHaveLength(1);
  });

  it("does not morph under reduced motion", async () => {
    vi.spyOn(window, "matchMedia").mockImplementation((query: string) =>
      ({ matches: query.includes("reduced-motion"), media: query, addEventListener: () => {}, removeEventListener: () => {} }) as unknown as MediaQueryList);

    await start();
    await press("ArrowRight");
    await press("Escape");

    expect(flights).toHaveLength(0);
    expect(part("card")).toBeNull();
  });
});
