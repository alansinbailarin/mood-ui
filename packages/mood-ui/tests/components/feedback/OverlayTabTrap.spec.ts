import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { defineComponent, nextTick, ref } from "vue";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import Modal from "../../../src/components/feedback/Modal.vue";
import Drawer from "../../../src/components/feedback/Drawer.vue";
import Select from "../../../src/components/forms/Select.vue";

/**
 * Tab keeps the focus in the top Modal or Drawer after it left the panel, and
 * carries on from where it was.
 */

let mounted: VueWrapper[] = [];

// happy-dom lays nothing out, and the trap only takes what has an offsetParent.
const offsetParent = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetParent");
beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, "offsetParent", {
    configurable: true,
    get(this: HTMLElement) {
      return this.parentElement;
    },
  });
});
afterAll(() => {
  if (offsetParent) Object.defineProperty(HTMLElement.prototype, "offsetParent", offsetParent);
  else delete (HTMLElement.prototype as { offsetParent?: unknown }).offsetParent;
});

afterEach(() => {
  mounted.forEach((w) => w.unmount());
  mounted = [];
  document.body.innerHTML = "";
});

const OPTIONS = [{ value: "a", label: "Alpha" }];

async function settle() {
  for (let i = 0; i < 4; i++) {
    await flushPromises();
    await nextTick();
    await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
  }
}

function mountHarness(template: string, state: Record<string, unknown> = {}) {
  const refs: Record<string, ReturnType<typeof ref>> = {};
  const Harness = defineComponent({
    components: { Modal, Drawer, Select },
    setup() {
      for (const [key, value] of Object.entries(state)) refs[key] = ref(value);
      return { ...refs, OPTIONS };
    },
    template,
  });
  mounted.push(mount(Harness, { attachTo: document.body }) as VueWrapper);
  return { refs };
}

function el<T extends HTMLElement = HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`Nothing matches ${selector}`);
  return found;
}

async function tab(shiftKey = false) {
  const event = new KeyboardEvent("keydown", { key: "Tab", shiftKey, bubbles: true, cancelable: true });
  (document.activeElement ?? document.body).dispatchEvent(event);
  await settle();
  return event;
}

function dropFocus() {
  (document.activeElement as HTMLElement | null)?.blur();
  expect(document.activeElement).toBe(document.body);
}

const focused = () => (document.activeElement as HTMLElement).dataset.field;

const FIELDS = `<input data-field="one" /><button type="button" tabindex="-1" data-field="skipped">x</button><input data-field="two" /><input data-field="three" />`;

describe.each(["Modal", "Drawer"])("%s Tab with the focus outside its panel", (name) => {
  const panel = `[data-modo-${name.toLowerCase()}-panel]`;

  async function openOne(slot = FIELDS, extra = "", attrs = "") {
    const harness = mountHarness(
      `${extra}<${name} v-model="open" :show-close="false" ariaLabel="Edit" ${attrs}>${slot}</${name}>`,
      { open: false, value: null },
    );
    harness.refs.open!.value = true;
    await settle();
    return harness;
  }

  it.each([
    [false, "three"],
    [true, "one"],
  ])("carries on from the field that lost the focus (shift: %s)", async (shift, expected) => {
    await openOne();
    el('[data-field="two"]').focus();
    dropFocus();

    const event = await tab(shift);

    expect(event.defaultPrevented).toBe(true);
    expect(focused()).toBe(expected);
  });

  it.each([
    [false, "three", "one"],
    [true, "one", "three"],
  ])("wraps round at the ends (shift: %s)", async (shift, from, expected) => {
    await openOne();
    el(`[data-field="${from}"]`).focus();
    dropFocus();

    await tab(shift);

    expect(focused()).toBe(expected);
  });

  it.each([
    [false, "one"],
    [true, "three"],
  ])("comes back from the page behind it (shift: %s)", async (shift, expected) => {
    await openOne(FIELDS, `<button type="button" data-field="page">Page</button>`);
    // Nothing in the panel held the focus yet that is still in it.
    el('[data-field="one"]').remove();
    el(panel).querySelector("input")!.insertAdjacentHTML("beforebegin", `<input data-field="one" />`);
    el('[data-field="page"]').focus();

    await tab(shift);

    expect(focused()).toBe(expected);
  });

  it("keeps the focus on a panel with nothing to tab to", async () => {
    await openOne("<p>Sure?</p>", `<button type="button" data-field="page">Page</button>`);
    el('[data-field="page"]').focus();

    await tab();

    expect(document.activeElement).toBe(el(panel));
  });

  it("does not let Shift+Tab leave from the panel itself", async () => {
    await openOne();
    el(panel).focus();

    const event = await tab(true);

    expect(event.defaultPrevented).toBe(true);
    expect(focused()).toBe("three");
  });

  it("leaves Tab inside the panel to the browser", async () => {
    await openOne();
    el('[data-field="two"]').focus();

    const event = await tab();

    expect(event.defaultPrevented).toBe(false);
  });

  it("leaves a Tab something else already took", async () => {
    await openOne(FIELDS, `<input data-field="page" @keydown="$event.preventDefault()" />`);
    el('[data-field="page"]').focus();

    await tab();

    expect(focused()).toBe("page");
  });

  it("leaves Tab in chrome that belongs to no layer, such as a toast", async () => {
    await openOne(FIELDS, `<div data-modo-overlay-ignore><button type="button" data-field="toast">Undo</button></div>`);
    el('[data-field="toast"]').focus();

    const event = await tab();

    expect(event.defaultPrevented).toBe(false);
    expect(focused()).toBe("toast");
  });

  it("leaves Tab alone while a list is open above it", async () => {
    await openOne(`<Select v-model="value" :options="OPTIONS" ariaLabel="Plain select" />`);
    el('[aria-label="Plain select"]').click();
    await settle();
    dropFocus();

    const event = await tab();

    expect(event.defaultPrevented).toBe(false);
  });

  it("gives the Tab to the top one only", async () => {
    const { refs } = mountHarness(
      `<${name} v-model="open" ariaLabel="Edit"><input data-field="under" />
         <${name} v-model="inner" :show-close="false" ariaLabel="Confirm"><input data-field="over" /></${name}>
       </${name}>`,
      { open: false, inner: false },
    );
    refs.open!.value = true;
    await settle();
    refs.inner!.value = true;
    await settle();
    dropFocus();

    await tab();

    expect(focused()).toBe("over");
  });

  it("leaves Tab to the page once closed", async () => {
    const { refs } = await openOne();
    refs.open!.value = false;
    await settle();
    (document.activeElement as HTMLElement | null)?.blur();

    const event = await tab();

    expect(event.defaultPrevented).toBe(false);
  });
});
