import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import Chart from "../../../src/components/data-display/Chart.vue";
import ModoProvider from "../../../src/components/ModoProvider.vue";
import { MorphTooltip, MorphTooltipContent } from "../../../src/components/feedback/morph-tooltip";

let mounted: VueWrapper[] = [];
const natives = {
  clientWidth: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth"),
  offsetWidth: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetWidth"),
  offsetHeight: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetHeight"),
};
// happy-dom lays nothing out: charts are 600 wide, a tooltip 120 by `panelHeight`.
let panelHeight = 24;
let panelWidth = 120;

beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => 600 });
  Object.defineProperty(HTMLElement.prototype, "offsetWidth", { configurable: true, get: () => panelWidth });
  Object.defineProperty(HTMLElement.prototype, "offsetHeight", { configurable: true, get: () => panelHeight });
});
afterAll(() => {
  for (const [name, descriptor] of Object.entries(natives)) {
    if (descriptor) Object.defineProperty(HTMLElement.prototype, name, descriptor);
    else delete (HTMLElement.prototype as unknown as Record<string, unknown>)[name];
  }
});
afterEach(() => {
  mounted.forEach((wrapper) => wrapper.unmount());
  mounted = [];
  document.body.innerHTML = "";
  panelHeight = 24;
  panelWidth = 120;
});

async function settle() {
  for (let i = 0; i < 4; i++) {
    await flushPromises();
    await nextTick();
    await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
  }
}

const tip = () => document.querySelector<HTMLElement>("[data-modo-morph-tooltip]");
const move = async (target: Element, clientX: number, clientY: number) => {
  target.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX, clientY }));
  await settle();
};

const rows = [
  { day: "Mon", sales: 12, orders: 4 },
  { day: "Tue", sales: 30, orders: 9 },
];
const series = [{ key: "sales", name: "Sales" }, { key: "orders", name: "Orders" }];

const CHARTS = [
  { name: "bar", props: { type: "bar", data: rows, index: "day", series }, area: ".modo-chart", first: [120, 60], second: [480, 60], texts: ["Mon", "Tue"] },
  { name: "line", props: { type: "line", data: rows, index: "day", series }, area: ".modo-chart", first: [50, 60], second: [590, 60], texts: ["Mon", "Tue"] },
  { name: "sparkline", props: { data: [4, 8], labels: ["Mon", "Tue"] }, area: "svg", first: [10, 10], second: [590, 10], texts: ["Mon", "Tue"] },
  { name: "radar", props: { type: "radar", data: rows.concat({ day: "Wed", sales: 8, orders: 2 }), index: "day", series, height: 220 }, area: ".modo-chart", first: [300, 40], second: [380, 160], texts: ["Mon", "Tue"] },
  { name: "donut", props: { type: "donut", data: [50, 50], labels: ["Web", "Store"], height: 220 }, area: ".modo-chart", first: [380, 110], second: [220, 110], texts: ["Web", "Store"] },
  { name: "heatmap", props: { type: "heatmap", data: [[1, 2]], labels: ["Mon", "Tue"], yLabels: ["AM"], height: 160 }, area: ".modo-chart", first: [150, 50], second: [500, 50], texts: ["Mon", "Tue"] },
];

describe.each(CHARTS)("$name chart tooltip", (chart) => {
  async function hovering() {
    mounted.push(mount(Chart, { props: chart.props as never, attachTo: document.body }) as VueWrapper);
    await settle();
    const area = document.querySelector(chart.area)!.closest(".modo-chart, [class*='modo-chart']") ?? document.querySelector(chart.area)!;
    const target = document.querySelector(chart.area) ?? area;
    await move(target, chart.first[0]!, chart.first[1]!);
    return target;
  }

  it("is a morph tooltip with no arrow, not the native one", async () => {
    await hovering();

    expect(tip()?.textContent).toContain(chart.texts[0]);
    expect(tip()!.classList.contains("modo-chart-tooltip")).toBe(true);
    expect(tip()!.querySelector(".modo-morph-tooltip__arrow")).toBeNull();
    expect(document.querySelector(".modo-tooltip")).toBeNull();
  });

  it("moves to the next point without being born again", async () => {
    const target = await hovering();
    const first = tip()!;
    first.dispatchEvent(new Event("animationend"));
    await settle();

    await move(target, chart.second[0]!, chart.second[1]!);

    expect(tip()).toBe(first);
    expect(first.dataset.modoPhase).toBe("open");
    expect(first.textContent).toContain(chart.texts[1]);
  });

  it("keeps what it says while it leaves", async () => {
    const target = await hovering();

    target.dispatchEvent(new PointerEvent("pointerleave", { bubbles: true }));
    await nextTick();
    await nextTick();

    expect(tip()?.dataset.modoPhase).toBe("closing");
    expect(tip()?.textContent).toContain(chart.texts[0]);
  });
});

describe("MorphTooltipContent at a point", () => {
  function at(extra: Record<string, unknown> = {}, radius?: string) {
    const point = ref({ x: 300, y: 200 });
    const open = ref(true);
    const Page = defineComponent({
      setup: () => () => {
        const tooltip = h(MorphTooltip, { trigger: "manual", open: open.value }, () =>
          h(MorphTooltipContent, { anchor: point.value, arrow: true, class: "mine", ...extra }, () => "Value"));
        return radius ? h(ModoProvider, { radius: radius as never }, () => tooltip) : tooltip;
      },
    });
    mounted.push(mount(Page, { attachTo: document.body }) as VueWrapper);
    return { point, open };
  }

  it("sits above the point it is given, with no trigger, and keeps the classes it was passed", async () => {
    at();
    await settle();

    expect(tip()!.style.left).toBe("240px");
    expect(tip()!.style.top).toBe(`${200 - 24 - 8}px`);
    expect(tip()!.classList.contains("mine")).toBe(true);
    expect(tip()!.hasAttribute("data-modo-anchored")).toBe(true);
  });

  it("follows the point when it moves", async () => {
    const { point } = at();
    await settle();

    point.value = { x: 400, y: 150 };
    await settle();

    expect(tip()!.style.left).toBe("340px");
  });

  it("keeps a one line capsule but caps the corners of taller content", async () => {
    panelHeight = 24;
    at({}, "full");
    await settle();
    expect(tip()!.style.getPropertyValue("--modo-morph-tooltip-radius")).toBe("9999px");
    mounted.pop()!.unmount();
    document.body.innerHTML = "";

    panelHeight = 80;
    at({}, "full");
    await settle();
    expect(tip()!.style.getPropertyValue("--modo-morph-tooltip-radius")).toBe("1rem");
    // Out of a capsule its own size, so the corners ease instead of snapping.
    expect(tip()!.style.getPropertyValue("--modo-morph-tooltip-seed-radius")).toBe("40px");
  });

  it("paints only the part of the arrow outside the panel, pushed into a curved edge", async () => {
    // A tiny capsule: no straight stretch of edge to sit on.
    panelWidth = 24;
    at({}, "full");
    await settle();
    const arrow = tip()!.querySelector<HTMLElement>(".modo-morph-tooltip__arrow")!;

    expect(arrow.style.clipPath).toMatch(/^polygon\(/);
    expect(Number.parseFloat(arrow.style.bottom)).toBeGreaterThan(-4);
  });

  it("leaves the arrow of a wide capsule at its edge", async () => {
    at({}, "full");
    await settle();

    expect(tip()!.querySelector<HTMLElement>(".modo-morph-tooltip__arrow")!.style.bottom).toBe("-4px");
  });
});
