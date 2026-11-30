<script setup lang="ts">
/**
 * Mood Kit's landing page. URL and keywords follow the kit SEO spec: the primary
 * keyword is "nuxt saas boilerplate"; "laravel nuxt saas starter kit" and
 * "multi-tenant saas boilerplate" sit in the copy. Structured data: a
 * SoftwareApplication with a placeholder Offer, FAQPage and a breadcrumb.
 */
import { Button, Tooltip, Typography } from "mood-ui";
import { ArrowRightIcon, PlusIcon } from "@heroicons/vue/24/outline";
import { useI18n } from "vue-i18n";
import { KIT_AI_PATH, KIT_BUY_URL, KIT_FAQ_IDS, KIT_PLANS, KIT_SUPPORT_EMAIL, KIT_TECH } from "~/utils/kit-config";
import { KIT_LANDING, KIT_TERMS, routeForSlug } from "~/utils/kit-docs";

// The whole width, with the site's header and no docs sidebar: the header's Docs button leads to the kit's docs.
definePageMeta({ layout: "landing" });

const { t } = useI18n();
const localePath = useLocalePath();
const router = useRouter();
const shape = useKitShape();
const site = useSiteConfig();

const title = t("kit.landing.seo.title");
const description = t("kit.landing.seo.description");
const ogTitle = t("kit.landing.seo.ogTitle");
const url = site.url + localePath(KIT_LANDING);

useSeoMeta({
  title,
  description,
  ogTitle,
  ogDescription: description,
  ogType: "website",
  twitterTitle: ogTitle,
  twitterDescription: description,
});
// The canonical is this locale's own URL; the alternates name both, and English as the default.
const switchLocalePath = useSwitchLocalePath();
const enUrl = site.url + switchLocalePath("en");
useHead({
  link: [
    { rel: "canonical", href: url },
    { rel: "alternate", hreflang: "en", href: enUrl },
    { rel: "alternate", hreflang: "es", href: site.url + switchLocalePath("es") },
    { rel: "alternate", hreflang: "x-default", href: enUrl },
  ],
});
defineOgImage("Default", { title: ogTitle, description, category: "Mood Kit" });

const faq = KIT_FAQ_IDS.map((id) => ({
  id,
  q: t(`kit.landing.faq.${id}.q`),
  a: t(`kit.landing.faq.${id}.a`),
}));

useSchemaOrg([
  {
    "@type": "SoftwareApplication",
    name: "Mood Kit",
    description,
    url,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Linux, macOS, Windows",
    softwareRequirements: "PHP 8.4, Node.js 22 or 24, PostgreSQL, Redis, Docker",
    inLanguage: ["en", "es"],
    keywords:
      "nuxt saas boilerplate, vue saas boilerplate, laravel nuxt saas starter kit, laravel vue saas starter kit, multi-tenant saas boilerplate, nuxt saas template",
    // Prices and checkout links come from utils/kit-config.ts. A plan without a Polar link yet has no url.
    offers: KIT_PLANS.map((plan) => ({
      "@type": "Offer",
      name: t(`kit.landing.pricing.${plan.id}.name`),
      ...(plan.url ? { url: plan.url } : {}),
      priceCurrency: "USD",
      price: String(plan.price),
      availability: "https://schema.org/InStock",
    })),
  },
  {
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  },
  defineBreadcrumb({
    itemListElement: [
      { name: "mood-ui", item: site.url + localePath("/") },
      { name: "Mood Kit", item: url },
    ],
  }),
]);

function go(e: MouseEvent, path: string) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
  e.preventDefault();
  router.push(localePath(path));
}
</script>

<template>
  <div class="flex flex-col pb-6">
    <KitLandingHero />

    <!-- Tools -->
    <section class="px-3 pt-16 sm:px-4 lg:px-6" aria-labelledby="kit-tech">
      <div class="mx-auto flex max-w-6xl flex-col items-center gap-6">
        <Typography id="kit-tech" as="h2" variant="body" size="small" weight="medium" color="muted" align="center">
          {{ t("kit.landing.tech.title") }}
        </Typography>
        <ul class="flex flex-wrap items-center justify-center gap-x-7 gap-y-3">
          <li v-for="name in KIT_TECH" :key="name" class="text-base font-semibold tracking-tight text-muted-foreground/80 sm:text-lg">{{ name }}</li>
        </ul>
      </div>
    </section>

    <KitLandingCards />

    <KitLandingPricing />

    <!-- Who -->
    <section class="px-3 py-12 sm:px-4 lg:px-6" aria-labelledby="kit-for">
      <div class="mx-auto grid max-w-7xl gap-4 md:grid-cols-2">
        <div :class="['flex flex-col gap-3 border border-border bg-background p-8', shape.panel.value]">
          <Typography id="kit-for" as="h2" variant="title" size="large" weight="semibold">{{ t("kit.landing.forTitle") }}</Typography>
          <Typography as="p" variant="body" color="muted" class="text-pretty">{{ t("kit.landing.forBody") }}</Typography>
        </div>
        <div :class="['flex flex-col gap-3 border border-border bg-background p-8', shape.panel.value]">
          <Typography as="h2" variant="title" size="large" weight="semibold">{{ t("kit.landing.notForTitle") }}</Typography>
          <Typography as="p" variant="body" color="muted" class="text-pretty">{{ t("kit.landing.notForBody") }}</Typography>
        </div>
      </div>
    </section>

    <!-- FAQ -->
    <section class="px-3 py-12 sm:px-4 lg:px-6" aria-labelledby="kit-faq">
      <div class="mx-auto flex max-w-3xl flex-col gap-8">
        <Typography id="kit-faq" as="h2" variant="display" size="small" weight="semibold" align="center">{{ t("kit.landing.faqTitle") }}</Typography>
        <div class="flex flex-col gap-3">
          <details v-for="f in faq" :key="f.id" :class="['group border border-border bg-background px-6 py-4', shape.card.value]">
            <summary class="flex cursor-pointer list-none items-center justify-between gap-3 font-medium">
              {{ f.q }}
              <PlusIcon class="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-45" aria-hidden="true" />
            </summary>
            <p class="mt-3 text-sm leading-relaxed text-muted-foreground">{{ f.a }}</p>
          </details>
        </div>
        <Typography as="p" variant="body" size="small" color="muted" align="center">
          <i18n-t keypath="kit.landing.supportNote" scope="global">
            <template #email>
              <a :href="`mailto:${KIT_SUPPORT_EMAIL}`" class="text-primary underline underline-offset-4">{{ KIT_SUPPORT_EMAIL }}</a>
            </template>
          </i18n-t>
        </Typography>
      </div>
    </section>

    <!-- Add-ons -->
    <section class="px-3 py-12 sm:px-4 lg:px-6" aria-labelledby="kit-addons">
      <div :class="['mx-auto flex max-w-3xl flex-col items-start gap-3 border border-border bg-background px-6 py-6', shape.card.value]">
        <Typography id="kit-addons" as="h2" variant="display" size="small" weight="semibold">{{ t("kit.landing.addOns.title") }}</Typography>
        <Typography as="p" variant="body" size="small" color="muted" class="text-pretty">{{ t("kit.landing.addOns.text") }}</Typography>
        <Button as="a" variant="outline" :href="localePath(KIT_AI_PATH)" @click="go($event, KIT_AI_PATH)">
          {{ t("kit.landing.addOns.cta") }}
        </Button>
      </div>
    </section>

    <!-- Closing call -->
    <section class="px-3 py-12 sm:px-4 lg:px-6" aria-labelledby="kit-cta">
      <div :class="['relative isolate mx-auto flex max-w-7xl flex-col items-center gap-4 overflow-hidden border border-border bg-background px-6 py-16 text-center', shape.panel.value]">
        <div aria-hidden="true" class="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-2/3 bg-gradient-to-t from-primary/10 to-transparent" />
        <Typography id="kit-cta" as="h2" variant="display" size="small" weight="semibold" align="center" class="text-balance">{{ t("kit.landing.ctaTitle") }}</Typography>
        <Typography as="p" variant="body" size="large" color="muted" align="center" class="max-w-2xl text-pretty">{{ t("kit.landing.ctaBody") }}</Typography>
        <div class="mt-4 flex flex-wrap justify-center gap-3">
          <Tooltip :content="t('kit.landing.tooltips.start')">
            <Button
              as="a"
              variant="outline"
              size="large"
              :href="localePath(routeForSlug('getting-started'))"
              @click="go($event, routeForSlug('getting-started'))"
            >
              {{ t("kit.landing.ctaStart") }}
            </Button>
          </Tooltip>
          <Tooltip :content="t('kit.landing.tooltips.buy')">
            <Button as="a" color="primary" size="large" :href="KIT_BUY_URL" rel="nofollow noopener" :icon="ArrowRightIcon" icon-position="right">
              {{ t("kit.landing.ctaBuy") }}
            </Button>
          </Tooltip>
        </div>
        <Typography as="p" variant="body" size="small" color="muted" align="center">
          <i18n-t keypath="kit.landing.termsNote" scope="global">
            <template #terms>
              <NuxtLinkLocale :to="KIT_TERMS" class="text-primary underline underline-offset-4">{{ t("kit.landing.termsLink") }}</NuxtLinkLocale>
            </template>
          </i18n-t>
        </Typography>
      </div>
    </section>
  </div>
</template>
