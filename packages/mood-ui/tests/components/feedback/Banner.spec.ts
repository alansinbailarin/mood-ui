import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import { mount, type VueWrapper } from "@vue/test-utils";
import Banner from "../../../src/components/feedback/Banner.vue";

/**
 * The banner opens and closes with the library's own motion tokens, so it is as quick as every other overlay, and the space it held closes
 * with it instead of vanishing at the end. happy-dom has no Web Animations: `animate` is stubbed and finished by hand.
 */

interface Flight {
  keyframes: Keyframe[];
  options: KeyframeAnimationOptions;
  onfinish: (() => void) | null;
}

let flights: Flight[] = [];
let mounted: VueWrapper[] = [];

beforeEach(() => {
  flights = [];
  Element.prototype.animate = function (keyframes: Keyframe[], options: KeyframeAnimationOptions) {
    const flight: Flight = { keyframes, options, onfinish: null };
    flights.push(flight);
    return flight as unknown as Animation;
  } as unknown as Element["animate"];
});

afterEach(() => {
  delete (Element.prototype as { animate?: unknown }).animate;
  document.documentElement.removeAttribute("style");
  mounted.forEach((wrapper) => wrapper.unmount());
  mounted = [];
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

function mountBanner(props: Record<string, unknown> = {}) {
  const wrapper = mount(Banner, { props: { title: "Heads up", dismissable: true, ...props }, attachTo: document.body });
  mounted.push(wrapper as VueWrapper);
  return wrapper;
}

const dismissButton = (wrapper: VueWrapper) => wrapper.find("button");
const finish = async () => {
  flights.at(-1)!.onfinish!();
  await nextTick();
};

/** The biggest share of the move any single 60 Hz frame takes, with the easing the animation was given. */
function biggestFrame(flight: Flight): number {
  const found = /cubic-bezier\(([^)]+)\)/.exec(String(flight.options.easing));
  const [x1, y1, x2, y2] = found ? found[1]!.split(",").map(Number) as [number, number, number, number] : [0, 0, 1, 1];
  const along = (a: number, b: number, u: number) => 3 * a * u * (1 - u) ** 2 + 3 * b * u ** 2 * (1 - u) + u ** 3;
  const ease = (t: number) => {
    let low = 0;
    let high = 1;
    for (let i = 0; i < 50; i++) {
      const mid = (low + high) / 2;
      if (along(x1, x2, mid) < t) low = mid;
      else high = mid;
    }
    return along(y1, y2, (low + high) / 2);
  };
  const frames = Math.max(1, Math.round(Number(flight.options.duration) / (1000 / 60)));
  return Math.max(...Array.from({ length: frames }, (_, i) => ease((i + 1) / frames) - ease(i / frames)));
}

describe("Banner motion", () => {
  it("opens in the base duration, easing out, from nothing to its own size", async () => {
    document.documentElement.style.setProperty("--duration-base", "220ms");
    mountBanner();
    await nextTick();

    expect(flights).toHaveLength(1);
    const [from, to] = flights[0]!.keyframes;
    expect(flights[0]!.options.duration).toBe(220);
    expect(from).toMatchObject({ opacity: 0, height: "0px", paddingTop: "0px", paddingBottom: "0px" });
    expect(to).toMatchObject({ opacity: 1 });
    // The end is a size in pixels it already has, not `auto`: nothing to measure on every frame.
    expect(String(to!.height)).toMatch(/px$/);
  });

  // It pushes the page below it, so a frame that takes a third of the move is felt as a jump. The library's own curves start at full speed
  // (decelerate takes 39% in the first frame) or rush through the middle (standard, 28 to 35%); ease-out keeps every frame small.
  it("never takes more than a fifth of the move in one frame, opening or closing", async () => {
    document.documentElement.style.setProperty("--duration-base", "220ms");
    document.documentElement.style.setProperty("--duration-fast", "140ms");
    const collapse = mountBanner();
    await nextTick();
    expect(biggestFrame(flights.at(-1)!), "opening").toBeLessThanOrEqual(0.2);

    await dismissButton(collapse).trigger("click");
    expect(biggestFrame(flights.at(-1)!), "collapse").toBeLessThanOrEqual(0.2);

    const shrink = mountBanner({ dismissAnimation: "shrink" });
    await nextTick();
    await dismissButton(shrink).trigger("click");
    expect(biggestFrame(flights.at(-1)!), "shrink").toBeLessThanOrEqual(0.2);
  });

  it("follows the tokens: a slower base duration makes a slower banner", async () => {
    document.documentElement.style.setProperty("--duration-base", "500ms");
    mountBanner();
    await nextTick();

    expect(flights[0]!.options.duration).toBe(500);
  });

  it("closes quickly with the fast duration, and says so only when it has closed", async () => {
    document.documentElement.style.setProperty("--duration-fast", "140ms");
    const wrapper = mountBanner();
    await nextTick();
    flights.length = 0;

    await dismissButton(wrapper).trigger("click");

    expect(flights).toHaveLength(1);
    expect(flights[0]!.options.duration).toBe(140);
    expect(flights[0]!.options.fill).toBe("forwards");
    expect(flights[0]!.keyframes.at(-1)).toMatchObject({ opacity: 0, height: "0px" });
    expect(wrapper.emitted("dismiss")).toBeUndefined();
    expect(wrapper.find("[role]").exists()).toBe(true);

    await finish();
    expect(wrapper.emitted("dismiss")).toHaveLength(1);
    expect(wrapper.find("[role]").exists()).toBe(false);
  });

  it("shrinks into its button and closes the space in the same time, so nothing jumps at the end", async () => {
    const wrapper = mountBanner({ dismissAnimation: "shrink" });
    await nextTick();
    flights.length = 0;

    await dismissButton(wrapper).trigger("click");

    expect(flights).toHaveLength(1);
    const end = flights[0]!.keyframes.at(-1)!;
    expect(String(end.transform)).toContain("scale(0)");
    expect(end).toMatchObject({ opacity: 0, height: "0px", marginBottom: "0px" });
    expect(flights[0]!.options.duration).toBeLessThanOrEqual(260);
    expect((wrapper.find("[role]").element as HTMLElement).style.transformOrigin).not.toBe("");

    await finish();
    expect(wrapper.emitted("dismiss")).toHaveLength(1);
  });

  it("emits dismiss once, however many times the button is pressed", async () => {
    const wrapper = mountBanner();
    await nextTick();
    flights.length = 0;

    await dismissButton(wrapper).trigger("click");
    await dismissButton(wrapper).trigger("click");
    expect(flights).toHaveLength(1);

    await finish();
    expect(wrapper.emitted("dismiss")).toHaveLength(1);
  });

  it("does not move under reduced motion: it appears and goes at once, still saying dismiss", async () => {
    vi.spyOn(window, "matchMedia").mockImplementation((query: string) =>
      ({ matches: query.includes("reduced-motion"), media: query, addEventListener: () => {}, removeEventListener: () => {} }) as unknown as MediaQueryList);
    const wrapper = mountBanner();
    await nextTick();
    expect(flights).toHaveLength(0);

    await dismissButton(wrapper).trigger("click");

    expect(flights).toHaveLength(0);
    expect(wrapper.emitted("dismiss")).toHaveLength(1);
    expect(wrapper.find("[role]").exists()).toBe(false);
  });

  it("still dismisses where the browser has no Web Animations", async () => {
    delete (Element.prototype as { animate?: unknown }).animate;
    const wrapper = mountBanner();
    await nextTick();

    await dismissButton(wrapper).trigger("click");

    expect(wrapper.emitted("dismiss")).toHaveLength(1);
    expect(wrapper.find("[role]").exists()).toBe(false);
  });

  it("keeps its roles and live regions", async () => {
    const alert = mountBanner({ color: "danger" });
    expect(alert.find("[role]").attributes("role")).toBe("alert");
    expect(alert.find("[role]").attributes("aria-live")).toBe("assertive");
    const status = mountBanner({ color: "info" });
    expect(status.find("[role]").attributes("role")).toBe("status");
  });
});
