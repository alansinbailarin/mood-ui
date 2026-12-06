import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import Chart from "../../../src/components/data-display/Chart.vue";

/**
 * On touch the browser sends a pointerdown, then a few pointermoves if it lets the page have the gesture, then a pointercancel and a
 * pointerleave when it scrolls; a plain tap sends no pointermove at all. The tooltip shows on a tap or while a finger drags, stays a
 * moment after it lifts, and goes at once on a cancel, a touch elsewhere or a scroll. The mouse is untouched.
 */

let mounted: VueWrapper[] = [];
const natives = {
  clientWidth: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth"),
  offsetWidth: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetWidth"),
  offsetHeight: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetHeight"),
};
beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => 600 });
  Object.defineProperty(HTMLElement.prototype, "offsetWidth", { configurable: true, get: () => 120 });
  Object.defineProperty(HTMLElement.prototype, "offsetHeight", { configurable: true, get: () => 24 });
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
  vi.useRealTimers();
});

async function settle() {
  for (let i = 0; i < 4; i++) {
    await flushPromises();
    await nextTick();
    await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
  }
}

const tip = () => document.querySelector<HTMLElement>("[data-modo-morph-tooltip]");
const rows = [
  { day: "Mon", sales: 12, orders: 4 },
  { day: "Tue", sales: 30, orders: 9 },
];
const series = [{ key: "sales", name: "Sales" }, { key: "orders", name: "Orders" }];

const CHARTS = [
  { name: "bar", props: { type: "bar", data: rows, index: "day", series }, area: ".modo-chart", first: [120, 60], second: [480, 60], texts: ["Mon", "Tue"], panY: true },
  { name: "line", props: { type: "line", data: rows, index: "day", series }, area: ".modo-chart", first: [50, 60], second: [590, 60], texts: ["Mon", "Tue"], panY: true },
  { name: "sparkline", props: { data: [4, 8], labels: ["Mon", "Tue"] }, area: "svg", first: [10, 10], second: [590, 10], texts: ["Mon", "Tue"], panY: true },
  { name: "radar", props: { type: "radar", data: rows.concat({ day: "Wed", sales: 8, orders: 2 }), index: "day", series, height: 220 }, area: ".modo-chart", first: [300, 40], second: [380, 160], texts: ["Mon", "Tue"], panY: false },
  { name: "donut", props: { type: "donut", data: [50, 50], labels: ["Web", "Store"], height: 220 }, area: ".modo-chart", first: [380, 110], second: [220, 110], texts: ["Web", "Store"], panY: false },
  { name: "heatmap", props: { type: "heatmap", data: [[1, 2]], labels: ["Mon", "Tue"], yLabels: ["AM"], height: 160 }, area: ".modo-chart", first: [150, 50], second: [500, 50], texts: ["Mon", "Tue"], panY: false },
];

const fire = (target: Element | Window, type: string, pointerType: string, at?: number[]) =>
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType, clientX: at?.[0] ?? 0, clientY: at?.[1] ?? 0 }));

describe.each(CHARTS)("$name chart on touch", (chart) => {
  async function mountChart() {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const wrapper = mount(Chart, { props: chart.props as never, attachTo: document.body });
    mounted.push(wrapper as VueWrapper);
    await settle();
    return document.querySelector(chart.area)!;
  }

  it("shows on a tap, with no pointermove, and follows the finger", async () => {
    const area = await mountChart();

    fire(area, "pointerdown", "touch", chart.first);
    await settle();
    expect(tip()?.textContent).toContain(chart.texts[0]);

    const shown = tip();
    fire(area, "pointermove", "touch", chart.second);
    await settle();
    expect(tip()).toBe(shown);
    expect(tip()!.textContent).toContain(chart.texts[1]);
  });

  it("stays a moment after the finger lifts, then goes, and a leave in between does not end it", async () => {
    const area = await mountChart();
    fire(area, "pointerdown", "touch", chart.first);
    await settle();

    fire(area, "pointerup", "touch");
    fire(area, "pointerleave", "touch");
    await nextTick();
    vi.advanceTimersByTime(1199);
    await nextTick();
    expect(tip()?.dataset.modoPhase).not.toBe("closing");

    vi.advanceTimersByTime(1);
    await nextTick();
    await nextTick();
    expect(tip()?.dataset.modoPhase).toBe("closing");
  });

  it("starts the wait over when the finger comes back down", async () => {
    const area = await mountChart();
    fire(area, "pointerdown", "touch", chart.first);
    await settle();
    fire(area, "pointerup", "touch");
    vi.advanceTimersByTime(1000);

    fire(area, "pointerdown", "touch", chart.second);
    await settle();
    vi.advanceTimersByTime(1000);
    await nextTick();

    expect(tip()?.dataset.modoPhase).not.toBe("closing");
  });

  it("goes at once when the browser takes the gesture for a scroll", async () => {
    const area = await mountChart();
    fire(area, "pointerdown", "touch", chart.first);
    await settle();

    fire(area, "pointercancel", "touch");
    await nextTick();
    await nextTick();

    expect(tip()?.dataset.modoPhase).toBe("closing");
  });

  it("goes at once on a touch anywhere else", async () => {
    const area = await mountChart();
    fire(area, "pointerdown", "touch", chart.first);
    await settle();
    fire(area, "pointerup", "touch");

    fire(document.body, "pointerdown", "touch");
    await nextTick();
    await nextTick();

    expect(tip()?.dataset.modoPhase).toBe("closing");
  });

  it("goes when the page scrolls under a lingering tooltip", async () => {
    const area = await mountChart();
    fire(area, "pointerdown", "touch", chart.first);
    await settle();
    fire(area, "pointerup", "touch");

    window.dispatchEvent(new Event("scroll"));
    await nextTick();
    await nextTick();

    expect(tip()?.dataset.modoPhase).toBe("closing");
  });

  it("leaves the mouse as it was: follows it, goes the moment it leaves, ignores a scroll", async () => {
    const area = await mountChart();
    fire(area, "pointermove", "mouse", chart.first);
    await settle();
    expect(tip()?.textContent).toContain(chart.texts[0]);

    fire(area, "pointerup", "mouse");
    window.dispatchEvent(new Event("scroll"));
    fire(document.body, "pointerdown", "mouse");
    vi.advanceTimersByTime(5000);
    await nextTick();
    expect(tip()?.dataset.modoPhase).not.toBe("closing");

    fire(area, "pointerleave", "mouse");
    await nextTick();
    await nextTick();
    expect(tip()?.dataset.modoPhase).toBe("closing");
  });

  it("lets a finger drag across it only where a vertical swipe can still scroll the page", async () => {
    const area = await mountChart();
    const plot = (area.closest("[class*='touch-']") ?? area) as HTMLElement;

    expect(plot.className.includes("touch-pan-y"), "touch-pan-y").toBe(chart.panY);
  });
});
