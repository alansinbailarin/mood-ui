<script setup lang="ts">
/** Bench (not linked): TablePagination at 343px (phone) and 800px, every size. ?theme=light|dark */
import { ref, computed } from "vue";
import { ModoProvider, TablePagination } from "mood-ui";
definePageMeta({ layout: false });
useHead({ meta: [{ name: "robots", content: "noindex" }] });
const route = useRoute();
const theme = computed(() => (route.query.theme === "dark" ? "dark" : "light"));
const radius = computed(() => (route.query.radius as any) || "medium");
const st = ref({ page: 2, pageSize: 25, total: 74 });
const sizes = ["xsmall", "small", "medium", "large"] as const;
</script>
<template>
  <ModoProvider scoped :theme="theme" :radius="radius" class="min-h-screen bg-background text-foreground p-4" :style="{ maxWidth: route.query.w ? route.query.w + 'px' : undefined, overflowX: 'hidden' }">
    <div v-for="w in [343, 800]" :key="w" class="mb-6">
      <p class="text-sm text-muted-foreground mb-2">{{ w }}px</p>
      <div class="flex flex-col gap-3">
        <div v-for="s in sizes" :key="s" :style="{ width: w + 'px', maxWidth: '100%' }" class="border border-border rounded-md overflow-hidden" :data-w="w" :data-size="s">
          <TablePagination :pagination="st" :size="s" embedded />
        </div>
      </div>
    </div>
  </ModoProvider>
</template>
