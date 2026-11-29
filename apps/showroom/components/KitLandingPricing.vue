<script setup lang="ts">
/**
 * The kit landing's plans: three cards side by side from md up (stacked on a phone), Individual highlighted with the launch
 * price and the regular one struck, one list of what every plan includes, and a note that add-ons are sold apart. Plans and links
 * live in utils/kit-config.ts; the words under `kit.landing.pricing`. A plan whose Polar link is empty gets a disabled button.
 */
import { Badge, Button, Card, Tooltip, Typography } from "mood-ui";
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
  <section id="pricing" class="scroll-mt-16 px-3 py-12 sm:px-4 lg:px-6" aria-labelledby="kit-pricing">
    <div class="mx-auto w-full max-w-6xl">
      <div class="mx-auto max-w-3xl text-center">
        <Typography id="kit-pricing" as="h2" variant="display" size="small" weight="semibold" align="center" class="text-balance">
          {{ t("kit.landing.pricing.title") }}
        </Typography>
        <Typography as="p" variant="body" size="large" color="muted" align="center" class="mt-4 text-pretty">
          {{ t("kit.landing.pricing.subtitle") }}
        </Typography>
      </div>

      <div class="mt-12 grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card
          v-for="plan in KIT_PLANS"
          :key="plan.id"
          padding="large"
          :divided="false"
          :class="['flex! h-full flex-col [&>div:nth-child(2)]:flex-1', plan.featured ? 'border-primary! ring-1 ring-primary' : '']"
          :data-plan="plan.id"
        >
          <template #header>
            <div class="flex items-center justify-between gap-3">
              <Typography as="h3" variant="title" size="large" weight="semibold">{{ t(`kit.landing.pricing.${plan.id}.name`) }}</Typography>
              <Badge v-if="plan.featured" color="primary" size="small">{{ t("kit.landing.pricing.individual.badge") }}</Badge>
            </div>
            <Typography as="p" variant="body" color="muted" class="mt-1">{{ t(`kit.landing.pricing.${plan.id}.who`) }}</Typography>
            <p class="mt-5 flex flex-wrap items-baseline gap-x-2">
              <span class="text-4xl font-semibold tracking-tight">{{ plan.price }}</span>
              <span class="text-sm text-muted-foreground">USD</span>
              <span v-if="plan.was" class="text-sm text-muted-foreground">
                <s>{{ plan.was }} USD</s>
                <span class="sr-only">{{ t("kit.landing.pricing.individual.wasLabel") }}</span>
              </span>
            </p>
          </template>

          <Typography as="p" variant="body" size="small" color="muted" class="text-pretty">{{ t(`kit.landing.pricing.${plan.id}.note`) }}</Typography>

          <template #footer>
            <Tooltip class="block w-full" :content="plan.url ? t('kit.landing.tooltips.buy') : t('kit.landing.pricing.soonTooltip')">
              <Button
                v-if="plan.url"
                as="a"
                :href="plan.url"
                rel="nofollow noopener"
                :color="plan.featured ? 'primary' : undefined"
                :variant="plan.featured ? undefined : 'outline'"
                size="large"
                class="w-full"
                :icon="ArrowRightIcon"
                icon-position="right"
              >
                {{ t(`kit.landing.pricing.${plan.id}.cta`) }}
              </Button>
              <Button v-else variant="outline" size="large" class="w-full" disabled>
                {{ t("kit.landing.pricing.soon") }}
              </Button>
            </Tooltip>
          </template>
        </Card>
      </div>

      <Card padding="large" class="mt-4">
        <Typography as="h3" variant="title" size="medium" weight="semibold">{{ t("kit.landing.pricing.includesTitle") }}</Typography>
        <ul class="mt-4 grid grid-cols-1 gap-x-8 gap-y-2 sm:grid-cols-2">
          <li v-for="id in KIT_PLAN_INCLUDES" :key="id" class="flex items-start gap-2 text-sm text-muted-foreground">
            <CheckIcon class="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <span>{{ t(`kit.landing.pricing.includes.${id}`) }}</span>
          </li>
        </ul>
      </Card>

      <Typography as="p" variant="body" size="small" color="muted" align="center" class="mt-4 text-pretty">
        <i18n-t keypath="kit.landing.pricing.addons" scope="global">
          <template #ai>
            <a :href="localePath('/kit/add-ons/ai')" class="text-primary underline underline-offset-4" @click="go">{{ t("kit.landing.pricing.addonsLink") }}</a>
          </template>
        </i18n-t>
      </Typography>
    </div>
  </section>
</template>
