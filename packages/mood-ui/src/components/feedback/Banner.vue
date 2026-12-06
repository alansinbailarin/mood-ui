<template> 
    <div 
        v-if="visible" 
        ref="bannerRef" 
        :role="liveRole" 
        :aria-live="liveness" 
        :class="['overflow-hidden', baseClasses, colorClasses, positionClasses, fullWidth ? 'rounded-none' : radiusClasses]" 
    > 
        <div v-if="showIcon" :class="['shrink-0', iconColorClasses]"> 
            <component :is="icon" v-if="icon" class="w-5 h-5" /> 
            <svg v-else-if="color === 'info'" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"> 
                <path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /> 
            </svg> 
            <svg v-else-if="color === 'warning'" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"> 
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" /> 
            </svg> 
            <svg v-else-if="color === 'danger'" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"> 
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" /> 
            </svg> 
            <svg v-else class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"> 
                <path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /> 
            </svg> 
        </div> 
 
        <div class="flex-1 min-w-0"> 
            <p v-if="title" :class="['font-semibold', titleColorClasses]">{{ title }}</p> 
            <div v-if="description || $slots.default" :class="[title ? 'mt-1' : '', bodyColorClasses]"> 
                <slot>{{ description }}</slot> 
            </div> 
        </div> 
 
        <div v-if="$slots.actions" class="shrink-0 ml-4"> 
            <slot name="actions" /> 
        </div> 
 
        <Button 
            v-if="dismissable" 
            ref="dismissBtnRef" 
            variant="text" 
            size="small" 
            radius="medium" 
            :icon="XMarkIcon" 
            :ariaLabel="loc.banner.dismiss" 
            :class="['shrink-0 ml-2', dismissClasses]" 
            @click="dismiss" 
        /> 
    </div> 
</template> 
 
<script setup lang="ts"> 
import { ref, computed, onMounted } from 'vue'; 
import type { Banner } from '../../interfaces/feedback/Banner.interface'; 
import { useResolvedRadius, useModoLocale } from '../../composables/useModoConfig'; 
import { motionDuration, prefersReducedMotion } from '../../utils/morph/morphEngine'; 
import Button from '../forms/Button.vue'; 
import { XMarkIcon } from '@heroicons/vue/24/outline'; 
 
const loc = useModoLocale(); 
 
const emit = defineEmits<{ dismiss: [] }>(); 
 
const props = withDefaults(defineProps<Banner>(), { 
    color: 'info', 
    variant: 'subtle', 
    dismissable: false, 
    dismissAnimation: 'collapse', 
    showIcon: true, 
    position: 'inline', 
    fullWidth: false, 
}); 
 
const radius = useResolvedRadius(() => props.radius); 
const radiusClasses = computed(() => { 
    switch (radius.value) { 
        case 'none': return 'rounded-none'; 
        case 'small': return 'rounded-sm'; 
        case 'large': return 'rounded-xl'; 
        case 'full': return 'rounded-3xl'; 
        default: return 'rounded-lg'; 
    } 
}); 
 
const visible = ref(true); 
const bannerRef = ref<HTMLElement | null>(null); 
const dismissBtnRef = ref<{ $el: HTMLElement } | null>(null); 
 
/**
 * What the banner is when it is closed up: no height, no padding, border or margin, so the space it held goes with it.
 */
const SHUT = {
    height: '0px',
    paddingTop: '0px',
    paddingBottom: '0px',
    borderTopWidth: '0px',
    borderBottomWidth: '0px',
    marginTop: '0px',
    marginBottom: '0px',
};

/** The banner as it rests, in pixels: animating to `auto` would measure it on every frame. */
function resting(el: HTMLElement) {
    const style = getComputedStyle(el);
    return {
        height: `${el.offsetHeight}px`,
        paddingTop: style.paddingTop,
        paddingBottom: style.paddingBottom,
        borderTopWidth: style.borderTopWidth,
        borderBottomWidth: style.borderBottomWidth,
        marginTop: style.marginTop,
        marginBottom: style.marginBottom,
    };
}

/**
 * CSS `ease-out`. The duration comes from the library's tokens but the curve does not: this animation pushes the page below it, and the
 * token curves (decelerate, standard) carry 28 to 50% of the move in one frame, which is felt as a jump. This one keeps each frame to
 * about a tenth at the base duration and a fifth at the fast one, and starts moving at once.
 */
const EASE = 'cubic-bezier(0, 0, 0.58, 1)';

/** Motion needs the browser's animations and a person who has not asked for less of it. */
const canMove = () => typeof Element !== 'undefined' && typeof Element.prototype.animate === 'function' && !prefersReducedMotion();

/**
 * Intro: the banner opens out to its size, easing out, in the base duration. It is the reverse of `collapse`, and quicker
 * than a modal because it only moves the page below it. Skipped under `prefers-reduced-motion`.
 */
onMounted(() => {
    const el = bannerRef.value;
    if (!el || !canMove()) return;
    el.animate(
        [
            { ...SHUT, opacity: 0, transform: 'translateY(-4px)' },
            { ...resting(el), opacity: 1, transform: 'translateY(0)' },
        ],
        { duration: motionDuration(el, 'base', 220), easing: EASE },
    );
});

/** 
 * Accessibility: 
 * - `danger`/`warning` → `role="alert"` + `aria-live="assertive"` (interrupts). 
 * - `info`/`success`   → `role="status"` + `aria-live="polite"` (queued). 
 * This matches WAI-ARIA guidance: assertive only for time-critical or error 
 * messages; polite for informative updates. 
 */ 
const liveRole = computed(() => (props.color === 'danger' || props.color === 'warning' ? 'alert' : 'status')); 
const liveness = computed<'assertive' | 'polite'>(() => (props.color === 'danger' || props.color === 'warning' ? 'assertive' : 'polite')); 
 
let dismissing = false;

function close() {
    visible.value = false;
    emit('dismiss');
}

const dismiss = () => {
    const el = bannerRef.value;
    if (!el || dismissing) return;
    dismissing = true;
    if (!canMove()) return close();

    // Out is quicker than in, and starts fast: the person has already decided. The space closes with it, in the same time.
    const options: KeyframeAnimationOptions = {
        duration: motionDuration(el, 'fast', 140),
        easing: EASE,
        fill: 'forwards',
    };
    const from = { ...resting(el), opacity: 1, transform: 'scale(1)' };

    // The button's root is an element once built; in development a comment can stand in front of it.
    const button = dismissBtnRef.value?.$el instanceof Element ? dismissBtnRef.value.$el : el.querySelector('button');
    if (props.dismissAnimation === 'shrink' && button) {
        // Into the button that was pressed.
        const bannerRect = el.getBoundingClientRect();
        const btnRect = button.getBoundingClientRect();
        el.style.transformOrigin = `${btnRect.left + btnRect.width / 2 - bannerRect.left}px ${btnRect.top + btnRect.height / 2 - bannerRect.top}px`;
        options.duration = motionDuration(el, 'base', 220);
        el.animate([from, { ...SHUT, opacity: 0, transform: 'scale(0)' }], options).onfinish = close;
    } else {
        el.animate([from, { ...SHUT, opacity: 0, transform: 'scale(1)' }], options).onfinish = close;
    }
};

const baseClasses = 'flex items-start gap-3 px-4 py-3 text-sm'; 
 
const positionClasses = computed(() => { 
    switch (props.position) { 
        case 'sticky-top': return 'sticky top-0 z-50'; 
        case 'sticky-bottom': return 'sticky bottom-0 z-50'; 
        default: return ''; 
    } 
}); 
 
const colorClasses = computed(() => { 
    const map: Record<string, Record<string, string>> = { 
        info: { 
            filled: 'bg-info text-info-foreground', 
            subtle: 'bg-info-subtle', 
            outline: 'border border-info/30 bg-card', 
        }, 
        warning: { 
            filled: 'bg-warning text-warning-foreground', 
            subtle: 'bg-warning-subtle', 
            outline: 'border border-warning/30 bg-card', 
        }, 
        danger: { 
            filled: 'bg-destructive text-destructive-foreground', 
            subtle: 'bg-destructive-subtle', 
            outline: 'border border-destructive/30 bg-card', 
        }, 
        success: { 
            filled: 'bg-success text-success-foreground', 
            subtle: 'bg-success-subtle', 
            outline: 'border border-success/30 bg-card', 
        }, 
    }; 
    return map[props.color]?.[props.variant] ?? map.info.subtle; 
}); 
 
const iconColorClasses = computed(() => { 
    if (props.variant === 'filled') return 'text-current/80'; 
    const map: Record<string, string> = { 
        info: 'text-info', 
        warning: 'text-warning', 
        danger: 'text-destructive', 
        success: 'text-success', 
    }; 
    return map[props.color] ?? 'text-info'; 
}); 
 
const titleColorClasses = computed(() => { 
    if (props.variant === 'filled') return ''; 
    const map: Record<string, string> = { 
        info: 'text-info', 
        warning: 'text-warning', 
        danger: 'text-destructive', 
        success: 'text-success', 
    }; 
    return map[props.color] ?? 'text-info'; 
}); 
 
const bodyColorClasses = computed(() => { 
    if (props.variant === 'filled') return 'text-current/90'; 
    const map: Record<string, string> = { 
        info: 'text-info/90', 
        warning: 'text-warning/90', 
        danger: 'text-destructive/90', 
        success: 'text-success/90', 
    }; 
    return map[props.color] ?? 'text-info/90'; 
}); 
 
const dismissClasses = computed(() => { 
    if (props.variant === 'filled') return 'text-current/70 hover:text-current hover:bg-current/10'; 
    const map: Record<string, string> = { 
        info: 'text-info/60 hover:text-info hover:bg-info/10', 
        warning: 'text-warning/60 hover:text-warning hover:bg-warning/10', 
        danger: 'text-destructive/60 hover:text-destructive hover:bg-destructive/10', 
        success: 'text-success/60 hover:text-success hover:bg-success/10', 
    }; 
    return map[props.color] ?? 'text-info/60 hover:text-info hover:bg-info/10'; 
}); 
</script>
