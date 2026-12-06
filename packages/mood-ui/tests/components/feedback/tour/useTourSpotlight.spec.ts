import { describe, expect, it } from "vitest";
import { defineComponent, h, nextTick, shallowRef } from "vue";
import { mount } from "@vue/test-utils";
import { useTourSpotlight } from "../../../../src/components/feedback/tour/useTourSpotlight";

function box(left: number, top: number): HTMLElement {
  const element = document.createElement("div");
  element.getBoundingClientRect = () => ({ x: left, y: top, top, left, right: left + 100, bottom: top + 20, width: 100, height: 20, toJSON: () => ({}) }) as DOMRect;
  return element;
}

describe("useTourSpotlight", () => {
  it("shades the screen, cuts the target out, and follows it when the page scrolls", async () => {
    const target = shallowRef<HTMLElement | null>(null);
    let spotlight!: ReturnType<typeof useTourSpotlight>;
    const wrapper = mount(
      defineComponent({
        setup() {
          spotlight = useTourSpotlight(target);
          return () => h("div");
        },
      }),
    );
    const screen = `M0 0H${window.innerWidth}V${window.innerHeight}H0Z`;
    // With no target the cut is shut to a point in the middle.
    expect(spotlight.path.value.startsWith(`${screen}M`)).toBe(true);
    expect(spotlight.ring.value).toBeNull();

    // A box 100 by 20 at (100, 100), padded by 8, at the medium corners (6) while the provider sets no radius.
    const element = box(100, 100);
    target.value = element;
    await nextTick();
    expect(spotlight.path.value.startsWith(`${screen}M98 92H`)).toBe(true);

    element.getBoundingClientRect = box(100, 40).getBoundingClientRect;
    window.dispatchEvent(new Event("scroll"));
    expect(spotlight.path.value.startsWith(`${screen}M98 32H`)).toBe(true);

    target.value = null;
    await nextTick();
    expect(spotlight.ring.value).toBeNull();
    wrapper.unmount();
  });
});
