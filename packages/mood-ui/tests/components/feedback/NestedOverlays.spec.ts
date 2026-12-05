import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, nextTick, ref, watch } from "vue";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { Dialog, DialogContent, DialogTrigger } from "../../../src/components/feedback/dialog";
import { Sheet, SheetContent } from "../../../src/components/feedback/sheet";
import { Popover, PopoverContent, PopoverTrigger } from "../../../src/components/layout/popover";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "../../../src/components/navigation/menu";
import { MorphSelect } from "../../../src/components/forms/morph-select";
import Modal from "../../../src/components/feedback/Modal.vue";
import Drawer from "../../../src/components/feedback/Drawer.vue";
import ToastContainer from "../../../src/components/feedback/ToastContainer.vue";
import AppShell from "../../../src/components/layout/AppShell.vue";
import PopoverPanel from "../../../src/components/layout/PopoverPanel.vue";
import Select from "../../../src/components/forms/Select.vue";
import MultiSelect from "../../../src/components/forms/MultiSelect.vue";
import Combobox from "../../../src/components/forms/Combobox.vue";
import DateField from "../../../src/components/forms/DateField.vue";
import DateRangeField from "../../../src/components/forms/DateRangeField.vue";
import DateTimeField from "../../../src/components/forms/DateTimeField.vue";
import MonthView from "../../../src/components/data-display/calendar/MonthView.vue";
import DropdownMenu from "../../../src/components/navigation/DropdownMenu.vue";
import { useToast } from "../../../src/composables/useToast";
import { usePopover } from "../../../src/composables/usePopover";
import PhoneInput from "../../../src/components/forms/PhoneInput.vue";
import Switcher from "../../../src/components/navigation/Switcher.vue";

/**
 * Lists, calendars and menus are teleported to <body>, so a DOM `contains`
 * check cannot tell them from "outside". These tests pin the layer contract:
 * a pick never dismisses what opened it, and an outside press or Escape only
 * closes the layer on top.
 */

let mounted: VueWrapper[] = [];

afterEach(() => {
  mounted.forEach((w) => w.unmount());
  mounted = [];
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

const OPTIONS = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta" },
];

const COMPONENTS = {
  Dialog,
  DialogContent,
  DialogTrigger,
  Sheet,
  SheetContent,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  MorphSelect,
  MorphSelectTrigger: MorphSelect.Trigger,
  MorphSelectContent: MorphSelect.Content,
  Modal,
  Drawer,
  ToastContainer,
  AppShell,
  PopoverPanel,
  Select,
  MultiSelect,
  Combobox,
  DateField,
  DateRangeField,
  DateTimeField,
  MonthView,
  DropdownMenu,
  PhoneInput,
  Switcher,
};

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
    components: COMPONENTS,
    setup() {
      for (const [key, value] of Object.entries(state)) refs[key] = ref(value);
      return { ...refs, OPTIONS };
    },
    template,
  });
  const wrapper = mount(Harness, { attachTo: document.body });
  mounted.push(wrapper as VueWrapper);
  return { wrapper, refs };
}

function el<T extends HTMLElement = HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`Nothing matches ${selector}`);
  return found;
}

const pointer = (type: string) =>
  new PointerEvent(type, { bubbles: true, cancelable: true, button: 0 });
const mouse = (type: string) =>
  new MouseEvent(type, { bubbles: true, cancelable: true, button: 0 });

/** A press the way a browser delivers it: Vue flushes between the events. */
async function press(target: HTMLElement) {
  target.dispatchEvent(pointer("pointerdown"));
  await nextTick();
  const down = mouse("mousedown");
  target.dispatchEvent(down);
  if (!down.defaultPrevented) {
    target.closest<HTMLElement>("button, input, [tabindex]")?.focus();
  }
  await nextTick();
  target.dispatchEvent(pointer("pointerup"));
  target.dispatchEvent(mouse("mouseup"));
  target.dispatchEvent(mouse("click"));
  await settle();
}

async function escape() {
  const target = (document.activeElement as HTMLElement | null) ?? document.body;
  target.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
  );
  await settle();
}

/* ---------- Parents ---------- */

interface Parent {
  name: string;
  template: (slot: string) => string;
  /** Where a press outside the parent lands. */
  outside: () => HTMLElement;
}

const body = (slot: string) => `<p data-body>Body</p>${slot}`;

const PARENTS: Parent[] = [
  {
    name: "Dialog",
    template: (slot) =>
      `<Dialog v-model:open="open"><DialogContent>${body(slot)}</DialogContent></Dialog>`,
    outside: () => el("[data-modo-dialog-scrim]"),
  },
  {
    name: "Sheet",
    template: (slot) =>
      `<Sheet v-model:open="open"><SheetContent>${body(slot)}</SheetContent></Sheet>`,
    outside: () => el("[data-modo-sheet-scrim]"),
  },
  {
    name: "Popover",
    template: (slot) =>
      `<Popover v-model:open="open"><PopoverTrigger>Open</PopoverTrigger><PopoverContent>${body(slot)}</PopoverContent></Popover>`,
    outside: () => document.body,
  },
  {
    name: "Modal",
    template: (slot) => `<Modal v-model="open" title="Edit">${body(slot)}</Modal>`,
    outside: () => el(".modo-modal-overlay"),
  },
  {
    name: "Drawer",
    template: (slot) => `<Drawer v-model="open" title="Edit">${body(slot)}</Drawer>`,
    outside: () => el(".modo-drawer-overlay"),
  },
];

/* ---------- Children ---------- */

interface Child {
  name: string;
  slot: string;
  open: () => Promise<void>;
  isOpen: () => boolean;
  /** Something to pick inside the teleported panel. */
  option: () => HTMLElement;
  picked?: (value: unknown) => boolean;
}

const expanded = (selector: string) => () =>
  document.querySelector(selector)?.getAttribute("aria-expanded") === "true";

const popoverPanel = ".modo-popover:not([data-modo-popover])";
const day = `${popoverPanel} button[data-day-index]:not([disabled])`;

const CHILDREN: Child[] = [
  {
    name: "MorphSelect",
    slot: `<MorphSelect v-model="value" :options="OPTIONS"><MorphSelectTrigger data-child /><MorphSelectContent /></MorphSelect>`,
    open: () => press(el("[data-child]")),
    isOpen: expanded("[data-child]"),
    option: () => el('[data-modo-morph-select-panel] [role="option"]'),
    picked: (value) => value === "a",
  },
  {
    name: "Select",
    slot: `<Select v-model="value" :options="OPTIONS" ariaLabel="Plain select" />`,
    open: () => press(el('[aria-label="Plain select"]')),
    isOpen: expanded('[aria-label="Plain select"]'),
    option: () => el(`${popoverPanel} [role="option"]`),
    picked: (value) => value === "a",
  },
  {
    name: "Combobox",
    slot: `<Combobox v-model="value" :options="OPTIONS" ariaLabel="Search people" />`,
    open: async () => {
      el("input").focus();
      await press(el("input"));
    },
    isOpen: () => document.querySelector(popoverPanel) !== null,
    option: () => el(`${popoverPanel} [role="option"]`),
    picked: (value) => value === "Alpha",
  },
  {
    name: "DateField",
    slot: `<DateField v-model="value" ariaLabel="Day field" />`,
    open: () => press(el('[aria-label="Day field"]')),
    isOpen: () => document.querySelector(popoverPanel) !== null,
    option: () => el(day),
    picked: (value) => value instanceof Date,
  },
  {
    name: "DateRangeField",
    slot: `<DateRangeField ariaLabel="Range field" />`,
    open: () => press(el('[aria-label="Range field"]')),
    isOpen: () => document.querySelector(popoverPanel) !== null,
    option: () => el(`${popoverPanel} button[aria-selected]:not([disabled])`),
  },
  {
    name: "Menu",
    slot: `<Menu><MenuTrigger data-child>Actions</MenuTrigger><MenuContent><MenuItem @click="value = 'a'">Rename</MenuItem></MenuContent></Menu>`,
    open: () => press(el("[data-child] button")),
    isOpen: expanded("[data-child] button"),
    option: () => el('[data-modo-menu] [role="menuitem"]'),
    picked: (value) => value === "a",
  },
  {
    name: "DropdownMenu",
    slot: `<DropdownMenu :items="[{ label: 'Rename', value: 'a' }]"><template #trigger="{ toggle }"><button type="button" data-child @click="toggle">More</button></template></DropdownMenu>`,
    open: () => press(el("[data-child]")),
    isOpen: () => document.querySelector(`${popoverPanel} [role="menuitem"]`) !== null,
    option: () => el(`${popoverPanel} [role="menuitem"]`),
  },
];

describe.each(PARENTS)("$name with a nested floating panel", (parent) => {
  async function setup(child: Child) {
    const harness = mountHarness(parent.template(child.slot), { open: false, value: null });
    harness.refs.open!.value = true;
    await settle();
    await child.open();
    expect(child.isOpen(), `${child.name} opened`).toBe(true);
    return harness;
  }

  describe.each(CHILDREN)("$name", (child) => {
    it("keeps the parent open when something is picked", async () => {
      const { refs } = await setup(child);

      await press(child.option());

      expect(refs.open!.value).toBe(true);
      if (child.picked) expect(child.picked(refs.value!.value)).toBe(true);
    });

    it("closes only the child on an outside press, then the parent", async () => {
      const { refs } = await setup(child);

      await press(parent.outside());
      expect(child.isOpen(), "child after the first press").toBe(false);
      expect(refs.open!.value, "parent after the first press").toBe(true);

      await press(parent.outside());
      expect(refs.open!.value, "parent after the second press").toBe(false);
    });

    it("closes only the child on Escape, then the parent", async () => {
      const { refs } = await setup(child);

      await escape();
      expect(child.isOpen(), "child after the first Escape").toBe(false);
      expect(refs.open!.value, "parent after the first Escape").toBe(true);

      await escape();
      expect(refs.open!.value, "parent after the second Escape").toBe(false);
    });
  });

  it("still closes on Escape after an outside press closed a list", async () => {
    const child = CHILDREN[0]!;
    const { refs } = await setup(child);

    await press(parent.outside());
    // A browser drops the focus with the list that held it.
    if (!document.activeElement?.isConnected) (document.activeElement as HTMLElement).blur();
    await escape();

    expect(refs.open!.value).toBe(false);
  });

  it("closes only the child on a press in the parent's own body", async () => {
    const child = CHILDREN[0]!;
    const { refs } = await setup(child);

    await press(el("[data-body]"));

    expect(child.isOpen()).toBe(false);
    expect(refs.open!.value).toBe(true);
  });
});

/* ---------- Deeper stacks and the other floating things ---------- */

const dialogOpen = () => document.querySelector("[data-modo-dialog]") !== null;

describe("layer stacking", () => {
  it("keeps a Dialog open while a calendar's month list is used", async () => {
    const { refs } = mountHarness(
      `<Dialog v-model:open="open"><DialogContent><MonthView :events="[]" /></DialogContent></Dialog>`,
      { open: true },
    );
    await settle();
    const month = el('[data-modo-dialog] [aria-label="Month"]');

    await press(month);
    await press(el(`${popoverPanel} [role="option"]`));
    expect(refs.open!.value).toBe(true);

    await press(month);
    await escape();
    expect(refs.open!.value).toBe(true);
    expect(month.getAttribute("aria-expanded")).toBe("false");
  });

  it("walks down Dialog > Popover > MorphSelect one layer per Escape", async () => {
    const { refs } = mountHarness(
      `<Dialog v-model:open="open"><DialogContent>
         <Popover v-model:open="inner"><PopoverTrigger>Filters</PopoverTrigger><PopoverContent>
           <MorphSelect :options="OPTIONS"><MorphSelectTrigger data-child /><MorphSelectContent /></MorphSelect>
         </PopoverContent></Popover>
       </DialogContent></Dialog>`,
      { open: true, inner: false },
    );
    await settle();
    refs.inner!.value = true;
    await settle();
    await press(el("[data-child]"));

    await press(el('[data-modo-morph-select-panel] [role="option"]'));
    expect([refs.open!.value, refs.inner!.value]).toEqual([true, true]);

    await press(el("[data-child]"));
    await escape();
    expect([refs.open!.value, refs.inner!.value]).toEqual([true, true]);
    await escape();
    expect([refs.open!.value, refs.inner!.value]).toEqual([true, false]);
    await escape();
    expect(refs.open!.value).toBe(false);
  });

  it("closes a Popover's open select, not the Popover, on a press in the Popover", async () => {
    const { refs } = mountHarness(
      `<Popover v-model:open="open"><PopoverTrigger>Filters</PopoverTrigger><PopoverContent>
         <p data-body>Body</p><Select :options="OPTIONS" ariaLabel="Plain select" />
       </PopoverContent></Popover>`,
      { open: false },
    );
    refs.open!.value = true;
    await settle();
    await press(el('[aria-label="Plain select"]'));

    await press(el("[data-body]"));

    expect(refs.open!.value).toBe(true);
    expect(expanded('[aria-label="Plain select"]')()).toBe(false);
  });

  it.each([
    ["Dialog", `<Dialog v-model:open="inner"><DialogContent><p data-inner>Inner</p></DialogContent></Dialog>`],
    ["Modal", `<Modal v-model="inner" title="Confirm"><p data-inner>Inner</p></Modal>`],
  ])("keeps a Dialog open under a %s opened from it", async (_name, child) => {
    const { refs } = mountHarness(
      `<Dialog v-model:open="open"><DialogContent><p data-body>Body</p>${child}</DialogContent></Dialog>`,
      { open: true, inner: false },
    );
    await settle();
    refs.inner!.value = true;
    await settle();

    await press(el("[data-inner]"));
    expect([refs.open!.value, refs.inner!.value]).toEqual([true, true]);

    el("[data-inner]").closest<HTMLElement>('[role="dialog"]')!.focus();
    await escape();
    expect([refs.open!.value, refs.inner!.value]).toEqual([true, false]);
  });

  it("closes a Dialog opened over a Modal without touching the Modal", async () => {
    const { refs } = mountHarness(
      `<Modal v-model="open" title="Edit"><Dialog v-model:open="inner"><DialogContent><p data-inner>Inner</p></DialogContent></Dialog></Modal>`,
      { open: false, inner: false },
    );
    refs.open!.value = true;
    await settle();
    refs.inner!.value = true;
    await settle();

    await press(el("[data-modo-dialog-scrim]"));
    expect([refs.open!.value, refs.inner!.value]).toEqual([true, false]);
  });

  it("keeps everything under a non-dismissable dialog", async () => {
    const { refs } = mountHarness(
      `<Popover v-model:open="open"><PopoverTrigger>Open</PopoverTrigger><PopoverContent>
         <Dialog v-model:open="inner"><DialogContent alert><p data-inner>Sure?</p></DialogContent></Dialog>
       </PopoverContent></Popover>`,
      { open: false, inner: false },
    );
    refs.open!.value = true;
    await settle();
    refs.inner!.value = true;
    await settle();

    await press(el("[data-modo-dialog-scrim]"));
    await escape();

    expect([refs.open!.value, refs.inner!.value]).toEqual([true, true]);
  });

  it("does not dismiss a Dialog when a toast is pressed", async () => {
    const { refs } = mountHarness(
      `<ToastContainer /><Dialog v-model:open="open"><DialogContent>Body</DialogContent></Dialog>`,
      { open: true },
    );
    await settle();
    useToast().info("Saved");
    await settle();

    await press(el(".modo-toast-container [role='status'], .modo-toast-container > div > *"));

    expect(refs.open!.value).toBe(true);
  });

  it("does not dismiss a Dialog on a press in a PopoverPanel the app drives itself", async () => {
    const { refs } = mountHarness(
      `<Dialog v-model:open="open"><DialogContent>
         <PopoverPanel :open="true"><button type="button" data-inner>Own panel</button></PopoverPanel>
       </DialogContent></Dialog>`,
      { open: true },
    );
    await settle();

    await press(el("[data-inner]"));

    expect(refs.open!.value).toBe(true);
  });

  it("leaves a Popover that was never dismissable by outside press in charge of its select", async () => {
    mountHarness(
      `<Dialog v-model:open="open"><DialogContent><MorphSelect :options="OPTIONS"><MorphSelectTrigger data-child /><MorphSelectContent /></MorphSelect></DialogContent></Dialog>`,
      { open: true },
    );
    await settle();
    expect(dialogOpen()).toBe(true);
    await press(el("[data-child]"));
    await press(el("[data-child]"));

    expect(expanded("[data-child]")()).toBe(false);
    expect(dialogOpen()).toBe(true);
  });

  it("closes a select inside the AppShell mobile drawer before the drawer", async () => {
    const { refs } = mountHarness(
      `<AppShell v-model:mobileOpen="open"><template #sidebar><p data-body>Menu</p><Select :options="OPTIONS" ariaLabel="Workspace" /></template></AppShell>`,
      { open: false },
    );
    refs.open!.value = true;
    await settle();
    const drawer = el('[role="dialog"][aria-modal="true"]');
    const trigger = drawer.querySelector<HTMLElement>('[aria-label="Workspace"]')!;

    await press(trigger);
    await press(el(`${popoverPanel} [role="option"]`));
    expect(refs.open!.value).toBe(true);

    await press(trigger);
    await escape();
    expect(refs.open!.value).toBe(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    await escape();
    expect(refs.open!.value).toBe(false);
  });

  it.each(["Dialog", "Sheet"])(
    "does not pull the %s closed when a nested list is scrolled up",
    async (name) => {
      // The pull-to-close gestures need the Web Animations API to attach.
      const animation = { pause() {}, play() {}, cancel() {}, currentTime: 0 };
      Element.prototype.animate = () => animation as unknown as Animation;
      try {
        const slot = `<Select :options="OPTIONS" ariaLabel="Plain select" />`;
        const template =
          name === "Dialog"
            ? `<Dialog v-model:open="open"><DialogTrigger label="Edit" /><DialogContent>${slot}</DialogContent></Dialog>`
            : `<Sheet v-model:open="open"><SheetContent>${slot}</SheetContent></Sheet>`;
        const { refs } = mountHarness(template, { open: false });
        if (name === "Dialog") await press(el("button.modo-morph-trigger"));
        else refs.open!.value = true;
        await settle();
        await press(el('[aria-label="Plain select"]'));

        const wheel = new WheelEvent("wheel", { deltaY: -200, bubbles: true, cancelable: true });
        el(`${popoverPanel} [role="option"]`).dispatchEvent(wheel);
        await settle();

        expect(wheel.defaultPrevented).toBe(false);
        expect(refs.open!.value).toBe(true);
      } finally {
        delete (Element.prototype as { animate?: unknown }).animate;
      }
    },
  );
});

/* ---------- Behaviour the stack must not take away ---------- */

describe("overlays keep what they did before", () => {
  it("closes a Modal on Escape from a PhoneInput whose country list is shut", async () => {
    const { refs } = mountHarness(
      `<Modal v-model="open" title="Edit"><PhoneInput ariaLabel="Phone" /></Modal>`,
      { open: false },
    );
    refs.open!.value = true;
    await settle();
    el('.modo-modal [aria-haspopup="listbox"]').focus();

    await escape();

    expect(refs.open!.value).toBe(false);
  });

  it("closes an open Switcher first when the focus is elsewhere in the Modal", async () => {
    const { refs } = mountHarness(
      `<Modal v-model="open" title="Edit"><Switcher :items="[{ value: 'a', label: 'Alpha' }]" /></Modal>`,
      { open: false },
    );
    refs.open!.value = true;
    await settle();
    const trigger = el('.modo-modal [aria-haspopup]');
    await press(trigger);
    el("[data-modo-modal-panel]").focus();

    await escape();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(refs.open!.value).toBe(true);
  });

  it("lets Escape through a popover that never closes on Escape", async () => {
    const Pinned = defineComponent({
      components: { PopoverPanel },
      setup: () => usePopover({ closeOnEscape: false }),
      template: `<button type="button" ref="triggerRef" data-pin @click="open">Pin</button>
        <PopoverPanel :open="isOpen" :style="panelStyle" @update:panelRef="panelRef = $event"><p>Pinned</p></PopoverPanel>`,
    });
    let isOpen = true;
    const Page = defineComponent({
      components: { ...COMPONENTS, Pinned },
      props: { report: { type: Function, required: true } },
      setup(props) {
        const open = ref(true);
        watch(open, (now) => props.report(now));
        return { open };
      },
      template: `<Dialog v-model:open="open"><DialogContent><Pinned /></DialogContent></Dialog>`,
    });
    mounted.push(
      mount(Page, { attachTo: document.body, props: { report: (now: boolean) => (isOpen = now) } }) as VueWrapper,
    );
    await settle();
    await press(el("[data-pin]"));
    expect(document.querySelector(popoverPanel)).not.toBeNull();

    await escape();

    expect(isOpen).toBe(false);
  });

  it.each([
    ["Dialog", `<Dialog v-model:open="open"><DialogContent><p data-inner>Sure?</p></DialogContent></Dialog>`, "[data-modo-dialog-scrim]"],
    ["Modal", `<Modal v-model="open" title="Sure?"><p data-inner>Sure?</p></Modal>`, ".modo-modal-overlay"],
  ])("closes a list left painted over a %s that its pick opened, before it", async (_name, overlay, backdrop) => {
    const Page = defineComponent({
      components: COMPONENTS,
      props: { report: { type: Function, required: true } },
      setup(props) {
        const value = ref<string[]>([]);
        const open = ref(false);
        watch(value, () => (open.value = true));
        watch(open, (now) => props.report(now));
        return { value, open, OPTIONS };
      },
      template: `<MultiSelect v-model="value" :options="OPTIONS" ariaLabel="People" />${overlay}`,
    });
    let isOpen = false;
    const wrapper = mount(Page, { attachTo: document.body, props: { report: (now: boolean) => (isOpen = now) } });
    mounted.push(wrapper as VueWrapper);
    const trigger = el('[aria-label="People"]');
    const listOpen = () => trigger.getAttribute("aria-expanded") === "true";
    const pickFirst = async () => {
      await press(trigger);
      await press(el(`${popoverPanel} [role="option"]`));
    };

    // The list stays open for more picks, painted over what the pick opened.
    await pickFirst();
    expect([isOpen, listOpen()]).toEqual([true, true]);

    await press(el("[data-inner]"));
    expect([isOpen, listOpen()]).toEqual([true, false]);

    await press(el(backdrop));
    expect(isOpen).toBe(false);
    await pickFirst();

    await press(el(backdrop));
    expect([isOpen, listOpen()]).toEqual([true, false]);

    await press(el(backdrop));
    await pickFirst();
    await escape();
    expect([isOpen, listOpen()]).toEqual([true, false]);
    // The focus did not leave for the list's field, so Escape still reaches it.
    await escape();
    expect(isOpen).toBe(false);
  });
});
