import { afterEach, describe, expect, it } from "vitest";
import { defineComponent, nextTick, ref } from "vue";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import Modal from "../../../src/components/feedback/Modal.vue";
import Drawer from "../../../src/components/feedback/Drawer.vue";
import Combobox from "../../../src/components/forms/Combobox.vue";
import Select from "../../../src/components/forms/Select.vue";

/**
 * Escape belongs to the top Modal or Drawer wherever the focus is: a Combobox
 * blurs its field on a pick, which leaves the focus on <body>.
 */

let mounted: VueWrapper[] = [];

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
  const closes: string[] = [];
  const Harness = defineComponent({
    components: { Modal, Drawer, Combobox, Select },
    setup() {
      for (const [key, value] of Object.entries(state)) refs[key] = ref(value);
      return { ...refs, OPTIONS, closed: (name: string) => closes.push(name) };
    },
    template,
  });
  mounted.push(mount(Harness, { attachTo: document.body }) as VueWrapper);
  return { refs, closes };
}

function el<T extends HTMLElement = HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`Nothing matches ${selector}`);
  return found;
}

/** The way a keyboard delivers it: to whatever holds the focus. */
async function escape(target: Element = document.activeElement ?? document.body) {
  const event = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  await settle();
  return event;
}

function dropFocus() {
  (document.activeElement as HTMLElement | null)?.blur();
  expect(document.activeElement).toBe(document.body);
}

describe.each(["Modal", "Drawer"])("%s Escape with the focus outside its panel", (name) => {
  const panel = `[data-modo-${name.toLowerCase()}-panel]`;

  async function openOne(attrs = "", slot = "<p>Body</p>", extra = "") {
    const harness = mountHarness(
      `${extra}<${name} v-model="open" title="Edit" ${attrs} @close="closed('only')">${slot}</${name}>`,
      { open: false, value: null },
    );
    harness.refs.open!.value = true;
    await settle();
    return harness;
  }

  it("closes after a Combobox pick blurred its field", async () => {
    const { refs } = await openOne("", `<Combobox v-model="value" :options="OPTIONS" ariaLabel="People" />`);
    const input = el<HTMLInputElement>("input");
    input.focus();
    await settle();
    el('.modo-popover [role="option"]').click();
    await settle();
    expect(refs.value!.value).toBe("Alpha");
    expect(document.activeElement).toBe(document.body);

    await escape();

    expect(refs.open!.value).toBe(false);
  });

  it("closes once when nothing holds the focus", async () => {
    const { refs, closes } = await openOne();
    dropFocus();

    const event = await escape();

    expect(refs.open!.value).toBe(false);
    expect(closes).toEqual(["only"]);
    expect(event.defaultPrevented).toBe(true);
  });

  it("closes when the focus is on something outside the overlay", async () => {
    const { refs } = await openOne("", "<p>Body</p>", `<button type="button" data-outside>Page</button>`);
    el("[data-outside]").focus();

    await escape();

    expect(refs.open!.value).toBe(false);
  });

  it("closes once on an Escape from inside the panel", async () => {
    const { closes } = await openOne();

    await escape(el(panel));

    expect(closes).toEqual(["only"]);
  });

  it("closes when it was mounted already open", async () => {
    const { refs } = mountHarness(`<${name} v-model="open" title="Edit">Body</${name}>`, { open: true });
    await settle();
    dropFocus();

    await escape();

    expect(refs.open!.value).toBe(false);
  });

  it("stays open when closeOnEscape is false", async () => {
    const { refs } = await openOne(`:close-on-escape="false"`);
    dropFocus();

    const event = await escape();

    expect(refs.open!.value).toBe(true);
    expect(event.defaultPrevented).toBe(false);
  });

  it("leaves an Escape something else already took", async () => {
    const { refs } = await openOne("", "<p>Body</p>", `<input data-outside @keydown="$event.preventDefault()" />`);
    el("[data-outside]").focus();

    await escape();

    expect(refs.open!.value).toBe(true);
  });

  it("closes a list opened inside it first", async () => {
    const { refs } = await openOne("", `<Select v-model="value" :options="OPTIONS" ariaLabel="Plain select" />`);
    const trigger = el('[aria-label="Plain select"]');
    trigger.click();
    await settle();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    dropFocus();

    await escape();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(refs.open!.value).toBe(true);

    dropFocus();
    await escape();
    expect(refs.open!.value).toBe(false);
  });

  it.each(["Modal", "Drawer"])("closes only a %s opened over it, then itself", async (child) => {
    const { refs, closes } = mountHarness(
      `<${name} v-model="open" title="Edit" @close="closed('under')">
         <${child} v-model="inner" title="Confirm" @close="closed('over')">Sure?</${child}>
       </${name}>`,
      { open: false, inner: false },
    );
    refs.open!.value = true;
    await settle();
    refs.inner!.value = true;
    await settle();
    dropFocus();

    await escape();
    expect(closes).toEqual(["over"]);
    expect([refs.open!.value, refs.inner!.value]).toEqual([true, false]);

    dropFocus();
    await escape();
    expect(closes).toEqual(["over", "under"]);
    expect(refs.open!.value).toBe(false);
  });

  it("keeps what is under a top one that does not close on Escape", async () => {
    const { refs } = mountHarness(
      `<${name} v-model="open" title="Edit">
         <${name} v-model="inner" title="Sure?" :close-on-escape="false">Sure?</${name}>
       </${name}>`,
      { open: false, inner: false },
    );
    refs.open!.value = true;
    await settle();
    refs.inner!.value = true;
    await settle();
    dropFocus();

    await escape();

    expect([refs.open!.value, refs.inner!.value]).toEqual([true, true]);
  });

  it("ignores Escape once closed", async () => {
    const { closes } = await openOne();
    dropFocus();
    await escape();
    dropFocus();

    const event = await escape();

    expect(closes).toEqual(["only"]);
    expect(event.defaultPrevented).toBe(false);
  });
});
