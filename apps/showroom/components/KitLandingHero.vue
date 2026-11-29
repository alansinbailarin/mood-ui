<script setup lang="ts">
/**
 * The kit landing's first screen: the launch price line in the primary color, then a rounded panel that fades to the
 * primary color at its lower corners, with a line of social proof, the promise (its second half in the primary color),
 * the way to buy and to the live demo, a note, and the product rising from the panel's bottom edge.
 */
import { Avatar, AvatarGroup, Button, Tooltip, Typography } from "mood-ui";
import { ArrowRightIcon, ArrowUpRightIcon } from "@heroicons/vue/24/outline";
import { useI18n } from "vue-i18n";
import { KIT_BUY_URL, KIT_DEMO_URL } from "~/utils/kit-config";

const { t } = useI18n();
const shape = useKitShape();
const PROOF = ["AG", "MR", "LS"] as const;
</script>

<template>
  <div class="flex flex-col h-[calc(100svh-3rem)] lg:h-[calc(100svh-4rem)] min-h-[40rem]">
    <p class="bg-primary text-primary-foreground flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-3 py-2 text-center text-sm">
      <span>{{ t("kit.landing.announcement.text") }}</span>
      <a
        :href="KIT_BUY_URL"
        target="_blank"
        rel="nofollow noopener"
        class="inline-flex items-center gap-1 font-semibold underline underline-offset-4 hover:no-underline"
      >
        {{ t("kit.landing.announcement.cta") }}
        <ArrowUpRightIcon class="size-4" aria-hidden="true" />
      </a>
    </p>

    <div class="flex min-h-0 flex-1 flex-col px-3 py-3 sm:px-4 sm:py-4 lg:px-6">
      <div :class="['relative isolate mx-auto flex min-h-0 w-full max-w-9xl flex-1 flex-col items-center overflow-hidden bg-background px-4 pt-10 sm:px-8 sm:pt-14', shape.panel.value]">
        <div
          aria-hidden="true"
          class="pointer-events-none absolute inset-0 -z-10 bg-primary opacity-15 [mask-image:radial-gradient(circle_at_0%_100%,black,transparent_45%),radial-gradient(circle_at_100%_100%,black,transparent_45%)]"
        />
        <div aria-hidden="true" class="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-gradient-to-t from-primary/5 to-transparent" />

        <div class="flex w-full max-w-5xl flex-col items-center text-center">
          <div :class="['flex items-center gap-2 border border-border bg-background py-1 pl-1 pr-3', shape.pill.value]">
            <AvatarGroup size="xsmall" aria-hidden="true">
              <Avatar v-for="initials in PROOF" :key="initials" :initials="initials" color="primary" />
            </AvatarGroup>
            <Typography as="span" variant="caption" color="muted">{{ t("kit.landing.hero.proof") }}</Typography>
          </div>

          <Typography as="h1" variant="display" size="medium" weight="semibold" align="center" class="mt-6 text-balance">
            {{ t("kit.landing.hero.title") }}
            <span class="text-primary">{{ t("kit.landing.hero.titleAccent") }}</span>
          </Typography>
          <Typography as="p" variant="body" size="large" color="muted" align="center" class="mt-6 max-w-3xl text-pretty">
            {{ t("kit.landing.hero.subtitle") }}
          </Typography>
          <div class="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Tooltip :content="t('kit.landing.tooltips.demo')">
              <Button as="a" :href="KIT_DEMO_URL" variant="outline" size="large">
                {{ t("kit.landing.ctaDemo") }}
              </Button>
            </Tooltip>
            <Tooltip :content="t('kit.landing.tooltips.buy')">
              <Button
                as="a"
                :href="KIT_BUY_URL"
                rel="nofollow noopener"
                color="primary"
                size="large"
                :icon="ArrowRightIcon"
                icon-position="right"
              >
                {{ t("kit.landing.ctaBuy") }}
              </Button>
            </Tooltip>
          </div>
          <Typography as="p" variant="caption" color="muted" class="mt-4">{{ t("kit.landing.hero.note") }}</Typography>
        </div>

        <div class="mt-10 min-h-0 w-full max-w-6xl flex-1 overflow-hidden sm:mt-14">
          <div :class="['border border-b-0 border-border bg-background/70 p-2 pb-0 sm:p-3 sm:pb-0', shape.panelTop.value]">
            <img
              src="/kit/hero-dashboard.webp"
              :alt="t('kit.landing.hero.imageAlt')"
              width="2000"
              height="1112"
              fetchpriority="high"
              :class="['block w-full border border-b-0 border-border', shape.innerTop.value]"
            >
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
