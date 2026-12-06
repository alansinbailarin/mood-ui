import { defineComponent, inject, provide, toRef, type InjectionKey, type Ref } from 'vue';

/** What a Topbar in the shell's header needs to know: whether the header already draws the line under it. */
interface TopbarScope {
    divided: Ref<boolean>;
}

const topbarScopeKey: InjectionKey<TopbarScope> = Symbol('AppShellTopbarScope');

/**
 * Wraps the shell's `topbar` slot (and nothing else: it renders no element). A Topbar inside it leaves its own `border-b` to the
 * header, so the two do not stack into a line twice as thick as the sidebar's.
 */
export const AppShellTopbarScope = defineComponent({
    name: 'AppShellTopbarScope',
    props: { divided: { type: Boolean, default: false } },
    setup(props, { slots }) {
        provide(topbarScopeKey, { divided: toRef(props, 'divided') });
        return () => slots.default?.();
    },
});

/** True when the header around this Topbar draws the line under it already. */
export function useHeaderDivides(): Ref<boolean> | null {
    return inject(topbarScopeKey, null)?.divided ?? null;
}
