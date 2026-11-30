<script setup lang="ts">
/**
 * What the kit does: a grid of cards (wide ones across the row, between rows of a large and a small one that swap sides), each with
 * a drawn mockup, a title, a sentence and a link to its docs, then the "and also" list of everything else. Cards, sizes and links live
 * in utils/kit-config.ts; the words under `kit.landing.cards` and `kit.landing.extras`.
 */
import { Button, Tooltip, Typography } from "mood-ui";
import {
  ArrowUpRightIcon,
  BeakerIcon,
  BellAlertIcon,
  BookOpenIcon,
  ChartBarSquareIcon,
  CubeTransparentIcon,
  DevicePhoneMobileIcon,
  LanguageIcon,
  MagnifyingGlassIcon,
  ServerStackIcon,
  ShieldCheckIcon,
  SwatchIcon,
  UserPlusIcon,
} from "@heroicons/vue/24/outline";
import type { Component } from "vue";
import { useI18n } from "vue-i18n";
import { KIT_CARDS, KIT_EXTRA_IDS, type KitCard } from "~/utils/kit-config";
import { routeForSlug } from "~/utils/kit-docs";

const { t } = useI18n();
const localePath = useLocalePath();
const router = useRouter();
const shape = useKitShape();

const SPAN = { wide: "md:col-span-12", large: "md:col-span-7", small: "md:col-span-5" } as const;
const ICONS: Record<(typeof KIT_EXTRA_IDS)[number], Component> = {
  mobile: DevicePhoneMobileIcon,
  dashboard: ChartBarSquareIcon,
  notifications: BellAlertIcon,
  search: MagnifyingGlassIcon,
  brand: SwatchIcon,
  locales: LanguageIcon,
  signup: UserPlusIcon,
  deploy: ServerStackIcon,
  security: ShieldCheckIcon,
  quality: BeakerIcon,
  datasets: CubeTransparentIcon,
  docs: BookOpenIcon,
};

const pathOf = (card: KitCard) => (card.slug ? routeForSlug(card.slug) : (card.path ?? ""));

function go(e: MouseEvent, path: string) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
  e.preventDefault();
  router.push(localePath(path));
}
</script>

<template>
  <section id="features" class="px-3 py-20 sm:px-4 lg:px-6" aria-labelledby="kit-capabilities">
    <div class="mx-auto w-full max-w-7xl">
      <div class="mx-auto max-w-3xl text-center">
        <Typography id="kit-capabilities" as="h2" variant="display" size="small" weight="semibold" align="center" class="text-balance">
          {{ t("kit.landing.capabilitiesTitle") }}
        </Typography>
        <Typography as="p" variant="body" size="large" color="muted" align="center" class="mt-4 text-pretty">
          {{ t("kit.landing.capabilitiesSubtitle") }}
        </Typography>
      </div>

      <div class="mt-12 grid grid-cols-1 gap-4 md:grid-cols-12">
        <article
          v-for="card in KIT_CARDS"
          :key="card.id"
          :class="['flex flex-col overflow-hidden border border-border bg-background', shape.panel.value, SPAN[card.size]]"
        >
          <KitFeatureMockup :id="card.id" :label="t(`kit.landing.cards.${card.id}.alt`)" />
          <div class="flex flex-1 flex-col items-start gap-3 px-6 pb-7 sm:px-8 sm:pb-8">
            <Typography as="h3" variant="title" size="large" weight="semibold" class="text-balance">
              {{ t(`kit.landing.cards.${card.id}.title`) }}
            </Typography>
            <Typography as="p" variant="body" color="muted" class="text-pretty">
              <KitInlineText :text="t(`kit.landing.cards.${card.id}.text`)" />
            </Typography>
            <Tooltip v-if="pathOf(card)" :content="t('kit.landing.cardTooltip')">
              <Button
                as="a"
                :href="localePath(pathOf(card))"
                color="primary"
                size="small"
                :icon="ArrowUpRightIcon"
                icon-position="right"
                class="mt-auto"
                @click="go($event, pathOf(card))"
              >
                {{ t(`kit.landing.cards.${card.id}.link`) }}
              </Button>
            </Tooltip>
          </div>
        </article>
      </div>

      <div class="mt-24">
        <div class="mx-auto max-w-3xl text-center">
          <Typography as="h2" variant="display" size="small" weight="semibold" align="center" class="text-balance">
            {{ t("kit.landing.extrasTitle") }}
          </Typography>
          <Typography as="p" variant="body" size="large" color="muted" align="center" class="mt-4 text-pretty">
            {{ t("kit.landing.extrasSubtitle") }}
          </Typography>
        </div>
        <ul class="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <li
            v-for="id in KIT_EXTRA_IDS"
            :key="id"
            :class="['flex flex-col gap-4 border border-border bg-background p-6 lg:[&:last-child:nth-child(3n+1)]:col-start-2 sm:max-lg:[&:last-child:nth-child(odd)]:col-span-2 sm:max-lg:[&:last-child:nth-child(odd)]:w-[calc(50%-0.5rem)] sm:max-lg:[&:last-child:nth-child(odd)]:justify-self-center', shape.card.value]"
          >
            <span :class="['flex size-11 items-center justify-center bg-primary/10 text-primary', shape.tile.value]" aria-hidden="true">
              <component :is="ICONS[id]" class="size-6" />
            </span>
            <div>
              <Typography as="h3" variant="title" size="small" weight="semibold">{{ t(`kit.landing.extras.${id}.title`) }}</Typography>
              <Typography as="p" variant="body" size="small" color="muted" class="mt-1 text-pretty">
                <KitInlineText :text="t(`kit.landing.extras.${id}.text`)" />
              </Typography>
            </div>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>
