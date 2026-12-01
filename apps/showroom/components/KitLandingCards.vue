<script setup lang="ts">
/**
 * What the kit does, as on the kit's own landing: a grid of cards, each a picture of the real product on a pattern ground
 * (KitFeatureMedia), a title, a sentence and a link to its docs, then the "and also" grid of everything else. A wide card
 * takes the whole row, with its words beside the picture from lg up, the picture on alternate sides; the large and small
 * cards of a row share their rows of the grid (subgrid), so their pictures end and their titles start at the same height.
 * Cards, sizes and links live in utils/kit-config.ts; the words under `kit.landing.cards` and `kit.landing.extras`.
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

const SPAN = {
  wide: "md:col-span-12 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]",
  large: "md:col-span-7 md:row-span-2 md:grid md:grid-rows-subgrid md:gap-y-0",
  small: "md:col-span-5 md:row-span-2 md:grid md:grid-rows-subgrid md:gap-y-0",
} as const;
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

// The wide cards alternate: the first shows its picture on the right, the next on the left.
const wideIds = KIT_CARDS.filter((c) => c.size === "wide").map((c) => c.id);
const pictureFirst = (card: KitCard) => card.size === "wide" && wideIds.indexOf(card.id) % 2 === 1;

const pathOf = (card: KitCard) => (card.slug ? routeForSlug(card.slug) : (card.path ?? ""));

function go(e: MouseEvent, path: string) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
  e.preventDefault();
  router.push(localePath(path));
}
</script>

<template>
  <section id="features" class="scroll-mt-16 px-3 py-24 sm:px-4 lg:px-6" aria-labelledby="kit-capabilities">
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
          :data-card="card.id"
        >
          <KitFeatureMedia :card="card" :alt="t(`kit.landing.cards.${card.id}.alt`)" :class="card.size === 'wide' && !pictureFirst(card) ? 'lg:order-last' : ''" />
          <div
            :class="[
              'flex flex-1 flex-col items-start gap-3 px-6 pb-7 pt-6 sm:px-8 sm:pb-8',
              card.size === 'wide' ? 'lg:justify-center lg:px-12 lg:py-12' : '',
            ]"
          >
            <Typography as="h3" variant="title" size="large" weight="semibold" class="text-balance">
              {{ t(`kit.landing.cards.${card.id}.title`) }}
            </Typography>
            <Typography as="p" variant="body" color="muted" class="text-pretty">
              <KitInlineText :text="t(`kit.landing.cards.${card.id}.text`)" />
            </Typography>
            <Tooltip v-if="pathOf(card)" :content="t('kit.landing.cardTooltip')" :wrapper-class="card.size === 'wide' ? 'mt-3' : 'mt-auto pt-3'">
              <Button
                as="a"
                :href="localePath(pathOf(card))"
                color="primary"
                size="small"
                :icon="ArrowUpRightIcon"
                icon-position="right"
                @click="go($event, pathOf(card))"
              >
                {{ t(`kit.landing.cards.${card.id}.link`) }}
              </Button>
            </Tooltip>
          </div>
        </article>
      </div>

      <div id="everyday" class="mt-24 scroll-mt-16">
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
            :class="['flex flex-col gap-4 border border-border bg-background p-6', shape.card.value]"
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
