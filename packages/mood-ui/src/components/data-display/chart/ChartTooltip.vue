<template>
    <!-- The charts' tooltip: the morph tooltip at a point the chart moves, so it is born once and then follows. -->
    <MorphTooltip trigger="manual" :open="open">
        <MorphTooltipContent :anchor="anchor" side="top" :offset="offset" size="small" class="modo-chart-tooltip">
            <slot />
        </MorphTooltipContent>
    </MorphTooltip>
</template>

<script setup lang="ts">
import MorphTooltip from '../../feedback/morph-tooltip/MorphTooltip.vue';
import MorphTooltipContent from '../../feedback/morph-tooltip/MorphTooltipContent.vue';
import './chart-tooltip.css';

defineProps<{
    open: boolean;
    /** Where it points, in viewport coordinates. */
    anchor: { x: number; y: number };
    offset: number;
}>();
</script>
