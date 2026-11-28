import { afterEach, describe, expect, it, vi } from "vitest";
import { findTourTarget, tourAnchorBox, waitForTourTarget } from "../../../../src/components/feedback/tour/tourAnchor";
import type { TourItem } from "../../../../src/interfaces/feedback/Tour.interface";

/** An element given a box of `size` pixels (jsdom lays nothing out), appended to `parent`. */
function box(size = 10, parent: HTMLElement = document.body, name?: string): HTMLElement {
  const element = document.createElement("div");
  if (name) element.dataset.tour = name;
  element.getBoundingClientRect = () => ({ x: 0, y: 0, top: 0, left: 0, right: size, bottom: size, width: size, height: size, toJSON: () => ({}) }) as DOMRect;
  parent.appendChild(element);
  return element;
}

const step = (target: TourItem["target"]): TourItem => ({ id: "s", target, title: "t", body: "b" });

afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
});

describe("tourAnchorBox", () => {
  it("frames only the line of tabs of an element marked data-tour-frame=tablist", () => {
    const tabs = box(400);
    tabs.dataset.tourFrame = "tablist";
    const list = box(30, tabs);
    list.setAttribute("role", "tablist");
    expect(tourAnchorBox(tabs)).toBe(list);
    list.remove();
    expect(tourAnchorBox(tabs)).toBe(tabs);
  });

  it("measures a wrapper that draws no box by its first child that has one", () => {
    const wrapper = box(0);
    wrapper.style.display = "contents";
    box(0, wrapper);
    const button = box(24, wrapper);
    expect(tourAnchorBox(wrapper)).toBe(button);
  });

  it("skips one with no size, a hidden one, a hidden-by-visibility one and an inert one", () => {
    expect(tourAnchorBox(box(0))).toBeNull();
    const hidden = box();
    hidden.hidden = true;
    expect(tourAnchorBox(hidden)).toBeNull();
    const invisible = box();
    invisible.style.visibility = "hidden";
    expect(tourAnchorBox(invisible)).toBeNull();
    const inert = box();
    inert.setAttribute("inert", "");
    expect(tourAnchorBox(inert)).toBeNull();
    expect(tourAnchorBox(box())).not.toBeNull();
  });
});

describe("findTourTarget", () => {
  it("has nothing for a step with no target", () => {
    expect(findTourTarget(step(undefined))).toBeNull();
  });

  it("takes a string as a CSS selector and the first match that shows", () => {
    box(0, document.body, "x");
    const shown = box(10, document.body, "x");
    expect(findTourTarget(step("[data-tour='x']"))).toBe(shown);
    expect(findTourTarget(step("[data-tour='missing']"))).toBeNull();
    expect(findTourTarget(step("[["))).toBeNull();
  });

  it("takes an element or a getter, and measures it", () => {
    const element = box();
    expect(findTourTarget(step(element))).toBe(element);
    expect(findTourTarget(step(() => element))).toBe(element);
    expect(findTourTarget(step(() => null))).toBeNull();
    expect(findTourTarget(step(box(0)))).toBeNull();
  });

  it("hands a string to the app's resolver, with the step, and measures what it gives", () => {
    const wrapper = box(0);
    wrapper.style.display = "contents";
    const inside = box(12, wrapper);
    const resolve = vi.fn(() => wrapper);
    const item = step("clients.toolbar");
    expect(findTourTarget(item, resolve)).toBe(inside);
    expect(resolve).toHaveBeenCalledWith("clients.toolbar", item);
    expect(findTourTarget(step("none"), () => null)).toBeNull();
  });

  it("says nothing when the getter or the resolver throws", () => {
    expect(findTourTarget(step(() => { throw new Error("no"); }))).toBeNull();
    expect(findTourTarget(step("x"), () => { throw new Error("no"); })).toBeNull();
  });
});

describe("waitForTourTarget", () => {
  it("answers at once when the target is there", async () => {
    const shown = box();
    await expect(waitForTourTarget(() => shown)).resolves.toBe(shown);
  });

  it("does not wait with a timeout of zero", async () => {
    await expect(waitForTourTarget(() => null, 0)).resolves.toBeNull();
  });

  it("waits for the target to appear", async () => {
    let late: HTMLElement | null = null;
    const waiting = waitForTourTarget(() => late, 1500);
    late = box();
    document.body.appendChild(document.createElement("i"));
    await expect(waiting).resolves.toBe(late);
  });

  it("gives up after the wait", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const waiting = waitForTourTarget(() => null, 1500);
    await vi.advanceTimersByTimeAsync(1500);
    await expect(waiting).resolves.toBeNull();
  });
});
