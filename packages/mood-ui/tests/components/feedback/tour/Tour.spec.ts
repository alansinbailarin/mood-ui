import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import ModoProvider from "../../../../src/components/ModoProvider.vue";
import Tour from "../../../../src/components/feedback/tour/Tour.vue";
import { es } from "../../../../src/config/locales/es";
import type { TourEnd, TourItem } from "../../../../src/interfaces/feedback/Tour.interface";

let mounted: VueWrapper[] = [];

/** An element in the page with a 100 by 30 box at (10, 10): jsdom lays nothing out. */
function target(name: string): HTMLElement {
  const element = document.createElement("div");
  element.dataset.tour = name;
  element.getBoundingClientRect = () => ({ x: 10, y: 10, top: 10, left: 10, right: 110, bottom: 40, width: 100, height: 30, toJSON: () => ({}) }) as DOMRect;
  document.body.appendChild(element);
  return element;
}

const steps: TourItem[] = [
  { id: "welcome", title: "Welcome", body: "The first card." },
  { id: "toolbar", target: "[data-tour='toolbar']", title: "Toolbar", body: "The second card." },
];

const part = (name: string) => document.body.querySelector<HTMLElement>(`[data-tour-part='${name}']`);
const press = (key: string) => window.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));

interface Mount {
  items?: TourItem[];
  open?: boolean;
  props?: Record<string, unknown>;
  provider?: Record<string, unknown>;
  slots?: Record<string, unknown>;
}

/** A Tour in a parent that owns `open`, collecting what it emits. */
function mountTour({ items = steps, open = true, props = {}, provider, slots }: Mount = {}) {
  const state = { open: ref(open), ends: [] as TourEnd[], steps: [] as Array<[number, string, number]>, indexes: [] as number[] };
  const Harness = defineComponent({
    setup() {
      return () => {
        const tour = h(
          Tour,
          {
            open: state.open.value,
            steps: items,
            "onUpdate:open": (value: boolean) => (state.open.value = value),
            "onUpdate:index": (value: number) => state.indexes.push(value),
            onStep: (index: number, id: string, total: number) => state.steps.push([index, id, total]),
            onEnd: (end: TourEnd) => state.ends.push(end),
            ...props,
          },
          slots as never,
        );
        return provider ? h(ModoProvider, provider, () => tour) : tour;
      };
    },
  });
  const wrapper = mount(Harness, { attachTo: document.body });
  mounted.push(wrapper as VueWrapper);
  return { wrapper, ...state };
}

beforeEach(() => {
  target("toolbar");
});
afterEach(() => {
  mounted.forEach((wrapper) => wrapper.unmount());
  mounted = [];
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("Tour", () => {
  it("shows nothing while closed, then the first step's card, announced, with the focus in it", async () => {
    const tour = mountTour({ open: false });
    await flushPromises();
    expect(part("card")).toBeNull();
    expect(part("shade")).toBeNull();

    tour.open.value = true;
    await flushPromises();

    expect(part("card")?.textContent).toContain("Welcome");
    expect(part("card")?.getAttribute("role")).toBe("dialog");
    expect(part("card")?.getAttribute("aria-modal")).toBe("true");
    expect(part("card")?.getAttribute("aria-labelledby")).toBeTruthy();
    expect(part("progress")?.textContent).toBe("1 of 2");
    expect(part("back")).toBeNull();
    expect(part("next")?.textContent).toContain("Next");
    expect(part("announcer")?.textContent).toBe("Step 1 of 2: Welcome");
    expect(part("shade")).not.toBeNull();
    expect(part("ring")).toBeNull();
    expect(document.activeElement).toBe(part("card"));
    expect(tour.steps).toEqual([[0, "welcome", 2]]);
    expect(tour.indexes).toEqual([0]);
  });

  it("starts at mount when it is already open", async () => {
    mountTour();
    await flushPromises();
    expect(part("card")).not.toBeNull();
  });

  it("goes on with the right arrow, back with the left one, and ends after the last step", async () => {
    const tour = mountTour();
    await flushPromises();

    press("ArrowRight");
    await flushPromises();
    expect(part("progress")?.textContent).toBe("2 of 2");
    expect(part("next")?.textContent).toContain("Done");
    expect(part("back")).not.toBeNull();
    expect(part("shade")?.firstElementChild?.getAttribute("style")).toContain("path(evenodd");
    // The ring lies one pixel inside the cut (10, 10, 100 by 30 padded by 8: from 3 to 117), at the medium corners less that pixel.
    expect(part("ring")?.querySelector("path")?.getAttribute("d")?.startsWith("M8 3H112A5 5 0 0 1 117 8")).toBe(true);

    press("ArrowLeft");
    await flushPromises();
    expect(part("progress")?.textContent).toBe("1 of 2");

    press("Enter");
    await flushPromises();
    part("next")?.click();
    await flushPromises();

    expect(tour.ends).toEqual([{ reason: "done", shown: 2, lastId: "toolbar" }]);
    expect(tour.open.value).toBe(false);
    expect(part("card")).toBeNull();
    expect(part("shade")).toBeNull();
  });

  it("skips with Esc and with the close button", async () => {
    const first = mountTour();
    await flushPromises();
    press("Escape");
    await flushPromises();
    expect(first.ends).toEqual([{ reason: "skip", shown: 1, lastId: "welcome" }]);
    expect(part("card")).toBeNull();

    const second = mountTour();
    await flushPromises();
    part("skip")?.click();
    await flushPromises();
    expect(second.ends[0]?.reason).toBe("skip");
  });

  it("ends with the reason closed when the app sets open to false", async () => {
    const tour = mountTour();
    await flushPromises();
    tour.open.value = false;
    await flushPromises();
    expect(tour.ends).toEqual([{ reason: "closed", shown: 1, lastId: "welcome" }]);
    expect(part("card")).toBeNull();
  });

  it("ends with the reason closed when it unmounts in the middle of a step", async () => {
    const tour = mountTour();
    await flushPromises();
    tour.wrapper.unmount();
    mounted = [];
    expect(tour.ends).toEqual([{ reason: "closed", shown: 1, lastId: "welcome" }]);
    expect(part("card")).toBeNull();
    expect(part("shade")).toBeNull();
  });

  it("gives the focus back where it was", async () => {
    const button = document.createElement("button");
    document.body.appendChild(button);
    button.focus();
    mountTour();
    await flushPromises();
    expect(document.activeElement).toBe(part("card"));
    press("Escape");
    await flushPromises();
    expect(document.activeElement).toBe(button);
  });

  it("does not open, and says so with update:open, when no step can show", async () => {
    const tour = mountTour({ items: [{ id: "gone", target: "[data-tour='nowhere']", title: "T", body: "B" }], props: { anchorTimeout: 0 } });
    await flushPromises();
    expect(tour.open.value).toBe(false);
    expect(tour.ends).toEqual([]);
    expect(part("card")).toBeNull();
  });

  it("leaves out a step whose when is false and counts only the ones that show", async () => {
    const tour = mountTour({ items: [steps[0]!, { id: "admin", title: "Admin", body: "B", when: () => false }, steps[1]!] });
    await flushPromises();
    expect(part("progress")?.textContent).toBe("1 of 2");
    expect(tour.steps[0]).toEqual([0, "welcome", 2]);
  });

  it("takes every click with the shade, unless block-target is off", async () => {
    mountTour();
    await flushPromises();
    const blocked = new MouseEvent("click", { bubbles: true, cancelable: true });
    part("shade")?.dispatchEvent(blocked);
    expect(blocked.defaultPrevented).toBe(true);
    expect(part("shade")?.dataset.block).toBe("true");
    mounted.forEach((wrapper) => wrapper.unmount());
    mounted = [];

    mountTour({ props: { blockTarget: false } });
    await flushPromises();
    const free = new MouseEvent("click", { bubbles: true, cancelable: true });
    part("shade")?.dispatchEvent(free);
    expect(free.defaultPrevented).toBe(false);
    expect(part("shade")?.dataset.block).toBe("false");
  });

  it("takes its words from the prop, then the provider's locale, then English", async () => {
    mountTour({ provider: { locale: es }, props: { labels: { next: "Vamos" } } });
    await flushPromises();
    expect(part("next")?.textContent).toContain("Vamos");
    expect(part("progress")?.textContent).toBe("1 de 2");
    expect(part("announcer")?.textContent).toBe("Paso 1 de 2: Welcome");
    expect(part("skip")?.getAttribute("aria-label")).toBe("Saltar el recorrido");
  });

  it("asks resolveTarget for a string target and measures what it gives", async () => {
    const own = target("own");
    const resolveTarget = vi.fn(() => own);
    mountTour({ items: [{ id: "a", target: "clients.toolbar", title: "T", body: "B" }], props: { resolveTarget } });
    await flushPromises();
    expect(resolveTarget).toHaveBeenCalledWith("clients.toolbar", expect.objectContaining({ id: "a" }));
    expect(part("ring")).not.toBeNull();
  });

  it("asks chrome for the room a header takes, and puts the card below a target inside the header", async () => {
    const header = document.createElement("header");
    document.body.appendChild(header);
    const inside = document.createElement("div");
    inside.getBoundingClientRect = () => ({ x: 10, y: 10, top: 10, left: 10, right: 110, bottom: 40, width: 100, height: 30, toJSON: () => ({}) }) as DOMRect;
    header.appendChild(inside);
    const chrome = vi.fn(() => ({ top: 64, left: 0, bar: header }));
    mountTour({ items: [{ id: "a", target: inside, title: "T", body: "B" }], props: { chrome } });
    await flushPromises();
    await nextTick();
    expect(chrome).toHaveBeenCalled();
    expect(part("card")).not.toBeNull();
  });

  it("gives the #card slot the step, its position, the totals and the actions", async () => {
    const seen: Array<Record<string, unknown>> = [];
    const tour = mountTour({
      slots: {
        card: (slot: { step: TourItem; index: number; position: number; total: number; last: boolean; next: () => void; skip: () => void }) => {
          seen.push({ id: slot.step.id, index: slot.index, position: slot.position, total: slot.total, last: slot.last });
          return h("button", { "data-custom": "", onClick: slot.next }, `custom ${slot.step.title}`);
        },
      },
    });
    await flushPromises();
    expect(document.body.querySelector("[data-custom]")?.textContent).toBe("custom Welcome");
    expect(part("next")).toBeNull();
    document.body.querySelector<HTMLElement>("[data-custom]")?.click();
    await flushPromises();
    expect(seen.at(-1)).toEqual({ id: "toolbar", index: 1, position: 2, total: 2, last: true });
    expect(tour.steps).toHaveLength(2);
  });

  it("moves to another step when the app changes index", async () => {
    const wrapper = mount(Tour, { props: { open: true, index: 0, steps }, attachTo: document.body });
    mounted.push(wrapper as VueWrapper);
    await flushPromises();
    expect(part("progress")?.textContent).toBe("1 of 2");

    await wrapper.setProps({ index: 1 });
    await flushPromises();
    expect(part("progress")?.textContent).toBe("2 of 2");
    expect(wrapper.emitted("update:index")).toEqual([[0], [1]]);
  });

  it("keeps Tab inside the card", async () => {
    mountTour();
    await flushPromises();
    const next = part("next")!;
    next.focus();
    const event = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(part("skip"));
  });
});
