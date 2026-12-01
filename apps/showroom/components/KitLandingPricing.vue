<script setup lang="ts">
/**
 * The kit landing's plans, drawn like the kit's own price list: a title and its line, then one card per plan side by side
 * from md up (stacked on a phone), Pro raised as the filled card with its launch price and the regular one struck, each
 * with its button to the Polar checkout, then what every plan includes and the note that add-ons are sold apart. Plans and
 * links live in utils/kit-config.ts; the words under `kit.landing.pricing`. A plan whose Polar link is empty gets a
 * disabled button.
 */
import { Badge, Button, SurfaceCard, SurfaceCardBody, Tooltip, Typography } from "mood-ui";
import { ArrowRightIcon, CheckIcon } from "@heroicons/vue/24/outline";
import { useI18n } from "vue-i18n";
import { KIT_PLANS, KIT_PLAN_INCLUDES } from "~/utils/kit-config";

const { t } = useI18n();
const localePath = useLocalePath();
const router = useRouter();

function go(e: MouseEvent) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
  e.preventDefault();
  router.push(localePath("/kit/add-ons/ai"));
}
</script>

<template>
  <section id="pricing" class="scroll-mt-16 px-3 py-24 sm:px-4 lg:px-6" aria-labelledby="kit-pricing">
    <div class="mx-auto flex w-full max-w-7xl flex-col items-center">
      <Typography id="kit-pricing" as="h2" variant="heading" size="large" weight="semibold" align="center" class="max-w-2xl text-balance">
        {{ t("kit.landing.pricing.title") }}
      </Typography>
      <Typography as="p" variant="body" size="medium" color="muted" align="center" class="mt-4 max-w-xl text-pretty">
        {{ t("kit.landing.pricing.subtitle") }}
      </Typography>

      <div class="mt-10 grid w-full gap-5 md:grid-cols-3">
        <SurfaceCard
          v-for="plan in KIT_PLANS"
          :key="plan.id"
          :framed="false"
          :variant="plan.featured ? 'filled' : 'outlined'"
          :data-plan="plan.id"
        >
          <SurfaceCardBody class="flex h-full flex-col">
            <div class="flex items-center justify-between gap-3">
              <Typography as="h3" variant="title" size="medium" weight="semibold">{{ t(`kit.landing.pricing.${plan.id}.name`) }}</Typography>
              <Badge v-if="plan.featured" :label="t('kit.landing.pricing.individual.badge')" color="primary" variant="subtle" size="small" />
            </div>
            <Typography as="p" variant="body" size="small" color="muted" class="mt-2">{{ t(`kit.landing.pricing.${plan.id}.who`) }}</Typography>

            <p class="mt-6 flex flex-wrap items-baseline gap-x-2">
              <Typography as="span" variant="display" size="small" weight="semibold">{{ plan.price }}</Typography>
              <Typography as="span" variant="body" size="small" color="muted">USD</Typography>
              <Typography v-if="plan.was" as="span" variant="body" size="small" color="muted">
                <s>{{ plan.was }} USD</s>
                <span class="sr-only">{{ t("kit.landing.pricing.individual.wasLabel") }}</span>
              </Typography>
            </p>
            <Typography as="p" variant="caption" color="muted" class="mt-2 text-pretty md:min-h-[3lh]">{{ t(`kit.landing.pricing.${plan.id}.note`) }}</Typography>

            <Tooltip wrapper-class="mt-6 w-full md:mt-auto md:pt-6" :content="plan.url ? t('kit.landing.tooltips.buy') : t('kit.landing.pricing.soonTooltip')">
              <Button
                v-if="plan.url"
                as="a"
                :href="plan.url"
                rel="nofollow noopener"
                color="primary"
                :variant="plan.featured ? undefined : 'outline'"
                size="medium"
                class="w-full"
                :icon="ArrowRightIcon"
                icon-position="right"
              >
                {{ t(`kit.landing.pricing.${plan.id}.cta`) }}
              </Button>
              <Button v-else variant="outline" size="medium" class="w-full" disabled>
                {{ t("kit.landing.pricing.soon") }}
              </Button>
            </Tooltip>
          </SurfaceCardBody>
        </SurfaceCard>
      </div>

      <SurfaceCard :framed="false" variant="outlined" class="mt-5 w-full">
        <SurfaceCardBody>
          <Typography as="h3" variant="title" size="medium" weight="semibold">{{ t("kit.landing.pricing.includesTitle") }}</Typography>
          <ul class="mt-5 grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
            <li v-for="id in KIT_PLAN_INCLUDES" :key="id" class="flex items-start gap-2.5">
              <CheckIcon class="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              <Typography as="span" variant="body" size="small">{{ t(`kit.landing.pricing.includes.${id}`) }}</Typography>
            </li>
          </ul>
        </SurfaceCardBody>
      </SurfaceCard>

      <Typography as="p" variant="body" size="small" color="muted" align="center" class="mt-6 max-w-2xl text-pretty">
        <i18n-t keypath="kit.landing.pricing.addons" scope="global">
          <template #ai>
            <a :href="localePath('/kit/add-ons/ai')" class="text-primary underline underline-offset-4" @click="go">{{ t("kit.landing.pricing.addonsLink") }}</a>
          </template>
        </i18n-t>
      </Typography>
    </div>
  </section>
</template>
