import { describe, it, expect, afterEach } from 'vitest';
import { defineComponent, nextTick, ref } from 'vue';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import Modal from '../../../src/components/feedback/Modal.vue';
import AppShell from '../../../src/components/layout/AppShell.vue';
import Topbar from '../../../src/components/layout/Topbar.vue';

function makeShell(topbarSpan?: 'full' | 'content') {
  return mount(AppShell, {
    props: topbarSpan ? { topbarSpan } : {},
    slots: {
      topbar: '<div data-testid="topbar">Topbar</div>',
      sidebar: '<div data-testid="sidebar">Sidebar</div>',
      default: '<div data-testid="main-content">Main</div>',
    },
    attachTo: document.body,
  });
}

describe('AppShell topbarSpan', () => {
  it('renders topbar before sidebar in document order in full mode (default)', () => {
    const wrapper = makeShell();
    const topbar = wrapper.find('[data-testid="topbar"]');
    const sidebar = wrapper.find('[data-testid="sidebar"]');
    // In full mode, topbar is rendered BEFORE sidebar in the DOM
    expect(
      topbar.element.compareDocumentPosition(sidebar.element) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    wrapper.unmount();
  });

  it('renders sidebar before topbar in document order when topbarSpan=content', () => {
    const wrapper = makeShell('content');
    const topbar = wrapper.find('[data-testid="topbar"]');
    const sidebar = wrapper.find('[data-testid="sidebar"]');
    // In content mode, sidebar is rendered BEFORE topbar in DOM
    expect(
      sidebar.element.compareDocumentPosition(topbar.element) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    wrapper.unmount();
  });

  it('topbar and main-content share the same grandparent in content mode', () => {
    const wrapper = makeShell('content');
    const topbar = wrapper.find('[data-testid="topbar"]');
    const main = wrapper.find('[data-testid="main-content"]');
    // Both topbar and main are in the same content column div
    expect(topbar.element.parentElement?.parentElement).toBe(
      main.element.parentElement?.parentElement,
    );
    wrapper.unmount();
  });

  it('sidebar and topbar have different grandparents in content mode (different columns)', () => {
    const wrapper = makeShell('content');
    const topbar = wrapper.find('[data-testid="topbar"]');
    const sidebar = wrapper.find('[data-testid="sidebar"]');
    // sidebar is in a different column than topbar
    expect(topbar.element.parentElement?.parentElement).not.toBe(
      sidebar.element.parentElement?.parentElement,
    );
    wrapper.unmount();
  });
});

describe('AppShell mobile drawer Escape', () => {
  let wrapper: VueWrapper | null = null;

  afterEach(() => {
    wrapper?.unmount();
    wrapper = null;
    document.body.innerHTML = '';
  });

  async function settle() {
    for (let i = 0; i < 4; i++) {
      await flushPromises();
      await nextTick();
      await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
    }
  }

  async function openDrawer() {
    const open = ref(false);
    const inner = ref(false);
    const closes: boolean[] = [];
    const Page = defineComponent({
      components: { AppShell, Modal },
      setup: () => ({ open, inner, set: (v: boolean) => { closes.push(v); open.value = v; } }),
      template: `<button type="button" data-outside>Page</button>
        <AppShell :mobile-open="open" @update:mobile-open="set">
          <template #sidebar><p data-body>Menu</p></template>
        </AppShell>
        <Modal v-model="inner" title="Confirm">Sure?</Modal>`,
    });
    wrapper = mount(Page, { attachTo: document.body }) as VueWrapper;
    open.value = true;
    await settle();
    return { open, inner, closes };
  }

  const drawer = () => document.querySelector<HTMLElement>('[role="dialog"][aria-label="Navigation menu"]')!;

  async function escape(target: Element = document.activeElement ?? document.body) {
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    await settle();
    return event;
  }

  function dropFocus() {
    (document.activeElement as HTMLElement | null)?.blur();
    expect(document.activeElement).toBe(document.body);
  }

  it('closes once when nothing holds the focus', async () => {
    const { open, closes } = await openDrawer();
    dropFocus();

    const event = await escape();

    expect(open.value).toBe(false);
    expect(closes).toEqual([false]);
    expect(event.defaultPrevented).toBe(true);
  });

  it('closes when the focus is on something outside the drawer', async () => {
    const { open } = await openDrawer();
    document.querySelector<HTMLElement>('[data-outside]')!.focus();

    await escape();

    expect(open.value).toBe(false);
  });

  it('closes once on an Escape from inside the drawer', async () => {
    const { closes } = await openDrawer();

    await escape(drawer().querySelector('[data-body]')!);

    expect(closes).toEqual([false]);
  });

  it('closes only a Modal opened over it, then itself', async () => {
    const { open, inner } = await openDrawer();
    inner.value = true;
    await settle();
    dropFocus();

    await escape();
    expect([open.value, inner.value]).toEqual([true, false]);

    dropFocus();
    await escape();
    expect(open.value).toBe(false);
  });

  it('leaves Escape alone while the breakpoint hides it', async () => {
    const { closes } = await openDrawer();
    // What `lg:hidden` gives on a wide screen.
    drawer().checkVisibility = () => false;
    dropFocus();

    const event = await escape();

    expect(closes).toEqual([]);
    expect(event.defaultPrevented).toBe(false);
  });

  it('ignores Escape once closed', async () => {
    const { closes } = await openDrawer();
    dropFocus();
    await escape();
    dropFocus();

    const event = await escape();

    expect(closes).toEqual([false]);
    expect(event.defaultPrevented).toBe(false);
  });
});


describe('AppShell with a Topbar in its header', () => {
  // The shell draws a 1px line under its header and the Topbar drew one of its own inside it: the two stacked into a line twice as thick
  // as the sidebar's.
  const bottomLines = (root: Element) => {
    const header = root.querySelector('header')!;
    const topbar = header.firstElementChild as HTMLElement;
    return {
      shell: header.classList.contains('border-b'),
      topbar: topbar.classList.contains('border-b'),
    };
  };
  const mountShell = (props: Record<string, unknown> = {}, topbar = '<Topbar />') =>
    mount(
      defineComponent({
        components: { AppShell, Topbar },
        template: `<AppShell v-bind="props"><template #topbar>${topbar}</template><template #sidebar><p>Menu</p></template><p>Main</p></AppShell>`,
        setup: () => ({ props }),
      }),
      { attachTo: document.body },
    );

  it('draws the line once, with the shell', () => {
    const wrapper = mountShell();
    expect(bottomLines(wrapper.element)).toEqual({ shell: true, topbar: false });
    wrapper.unmount();
  });

  it('does the same with the topbar spanning only the content', () => {
    const wrapper = mountShell({ topbarSpan: 'content' });
    expect(bottomLines(wrapper.element)).toEqual({ shell: true, topbar: false });
    wrapper.unmount();
  });

  it('keeps the Topbar line when the shell draws none', () => {
    const wrapper = mountShell({ divider: false });
    expect(bottomLines(wrapper.element)).toEqual({ shell: false, topbar: true });
    wrapper.unmount();
  });

  it('keeps no Topbar line when the app turns it off itself', () => {
    const wrapper = mountShell({ divider: false }, '<Topbar :divider="false" />');
    expect(bottomLines(wrapper.element)).toEqual({ shell: false, topbar: false });
    wrapper.unmount();
  });

  it('leaves a Topbar anywhere else in the page its own line', () => {
    const inMain = mount(
      defineComponent({
        components: { AppShell, Topbar },
        template: '<AppShell><template #topbar><div>Brand</div></template><template #sidebar><p>Menu</p></template><Topbar data-inner /></AppShell>',
      }),
      { attachTo: document.body },
    );
    expect(inMain.element.querySelector('[data-inner]')!.classList.contains('border-b')).toBe(true);
    inMain.unmount();

    const alone = mount(Topbar, { attachTo: document.body });
    expect(alone.element.classList.contains('border-b')).toBe(true);
    alone.unmount();
  });
});
