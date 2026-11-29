<script setup lang="ts">
/**
 * What the kit does: a grid of picture cards (one wide, then rows of a large and a small one that swap sides), each with
 * a title, a sentence and a link to its docs, then the "and also" list of everything else. Cards, sizes and links live
 * in utils/kit-config.ts; the words under `kit.landing.cards` and `kit.landing.extras`.
 */
import { Button, Tooltip, Typography } from "mood-ui";
import {
  ArrowUpRightIcon,
  BellAlertIcon,
  BookOpenIcon,
  ChartBarSquareIcon,
  ClockIcon,
  CubeTransparentIcon,
  DocumentMagnifyingGlassIcon,
  GlobeAltIcon,
  LockClosedIcon,
  MagnifyingGlassIcon,
  MapIcon,
  RocketLaunchIcon,
  ServerStackIcon,
  ShieldCheckIcon,
  SwatchIcon,
  UserCircleIcon,
  UserPlusIcon,
} from "@heroicons/vue/24/outline";
import type { Component } from "vue";
import { useI18n } from "vue-i18n";
import { KIT_CARDS, KIT_EXTRA_IDS, type KitCard } from "~/utils/kit-config";
import { routeForSlug } from "~/utils/kit-docs";

const { t } = useI18n();
const localePath = useLocalePath();
const router = useRouter();

const SPAN = { wide: "md:col-span-12", large: "md:col-span-7", small: "md:col-span-5" } as const;
const ICONS: Record<(typeof KIT_EXTRA_IDS)[number], Component> = {
  signup: UserPlusIcon,
  onboarding: RocketLaunchIcon,
  notifications: BellAlertIcon,
  search: MagnifyingGlassIcon,
  dashboard: ChartBarSquareIcon,
  history: ClockIcon,
  files: LockClosedIcon,
  maps: MapIcon,
  audit: DocumentMagnifyingGlassIcon,
  profile: UserCircleIcon,
  datasets: CubeTransparentIcon,
  deploy: ServerStackIcon,
  security: ShieldCheckIcon,
  design: SwatchIcon,
  docs: BookOpenIcon,
  domains: GlobeAltIcon,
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
          :class="['flex flex-col overflow-hidden rounded-[2rem] border border-border bg-background', SPAN[card.size]]"
        >
          <img
            :src="`/kit/features/${card.id}.webp`"
            :alt="t(`kit.landing.cards.${card.id}.alt`)"
            :width="card.width"
            :height="card.height"
            loading="lazy"
            class="block h-auto w-full"
          >
          <div class="flex flex-1 flex-col items-start gap-3 px-6 pb-7 sm:px-8 sm:pb-8">
            <Typography as="h3" variant="title" size="large" weight="semibold" class="text-balance">
              {{ t(`kit.landing.cards.${card.id}.title`) }}
            </Typography>
            <Typography as="p" variant="body" color="muted" class="text-pretty">
              {{ t(`kit.landing.cards.${card.id}.text`) }}
            </Typography>
            <Tooltip :content="t('kit.landing.cardTooltip')">
              <Button
                as="a"
                :href="localePath(pathOf(card))"
                color="primary"
                size="small"
                radius="full"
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
            class="flex flex-col gap-4 rounded-3xl border border-border bg-background p-6 lg:[&:last-child:nth-child(3n+1)]:col-start-2"
          >
            <span class="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary" aria-hidden="true">
              <component :is="ICONS[id]" class="size-6" />
            </span>
            <div>
              <Typography as="h3" variant="title" size="small" weight="semibold">{{ t(`kit.landing.extras.${id}.title`) }}</Typography>
              <Typography as="p" variant="body" size="small" color="muted" class="mt-1 text-pretty">
                {{ t(`kit.landing.extras.${id}.text`) }}
              </Typography>
            </div>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>
