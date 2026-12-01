<script setup lang="ts">
/**
 * Mood Kit's landing page. URL and keywords follow the kit SEO spec: the primary
 * keyword is "nuxt saas boilerplate"; "laravel nuxt saas starter kit" and
 * "multi-tenant saas boilerplate" sit in the copy. Structured data: a
 * SoftwareApplication with a placeholder Offer, FAQPage and a breadcrumb.
 */
import { Accordion, Button, SurfaceCard, SurfaceCardBody, Tooltip, Typography } from "mood-ui";
import { ArrowRightIcon, CheckIcon, XMarkIcon } from "@heroicons/vue/24/outline";
import { ref } from "vue";
import { useI18n } from "vue-i18n";
import { KIT_BUY_URL, KIT_FAQ_IDS, KIT_PLANS, KIT_SUPPORT_EMAIL, KIT_TECH } from "~/utils/kit-config";
import { KIT_LANDING, KIT_PRIVACY, KIT_TERMS, routeForSlug } from "~/utils/kit-docs";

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
// mood-ui's Accordion, as on the kit's landing, with the first question open. Every answer is in the page's HTML.
const faqItems = faq.map((f) => ({ value: f.id, title: f.q }));
const openFaq = ref<string | number | null>(faq[0]?.id ?? null);

const WHO = [
  { id: "for", icon: CheckIcon, title: "kit.landing.forTitle", body: "kit.landing.forBody" },
  { id: "notFor", icon: XMarkIcon, title: "kit.landing.notForTitle", body: "kit.landing.notForBody" },
] as const;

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
  <div class="flex flex-col">
    <KitLandingHero />

    <!-- Tools -->
    <section class="px-3 pt-16 sm:px-4 lg:px-6" aria-labelledby="kit-tech">
      <div class="mx-auto flex max-w-6xl flex-col items-center">
        <Typography id="kit-tech" as="h2" variant="caption" color="muted" align="center">{{ t("kit.landing.tech.title") }}</Typography>
        <ul class="mt-6 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
          <li v-for="name in KIT_TECH" :key="name" class="text-base font-semibold tracking-tight text-muted-foreground sm:text-lg">{{ name }}</li>
        </ul>
      </div>
    </section>

    <KitLandingCards />

    <KitLandingPricing />

    <!-- Who -->
    <section class="px-3 py-12 sm:px-4 lg:px-6" aria-labelledby="kit-for">
      <div class="mx-auto grid max-w-7xl gap-5 md:grid-cols-2">
        <SurfaceCard v-for="w in WHO" :key="w.id" :framed="false" variant="outlined">
          <SurfaceCardBody>
            <span :class="['flex size-11 items-center justify-center', shape.tile.value, w.id === 'for' ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground']" aria-hidden="true">
              <component :is="w.icon" class="size-6" />
            </span>
            <Typography :id="w.id === 'for' ? 'kit-for' : undefined" as="h2" variant="title" size="large" weight="semibold" class="mt-5">{{ t(w.title) }}</Typography>
            <Typography as="p" variant="body" color="muted" class="mt-2 text-pretty">{{ t(w.body) }}</Typography>
          </SurfaceCardBody>
        </SurfaceCard>
      </div>
    </section>

    <!-- FAQ -->
    <section id="faq" class="scroll-mt-16 px-3 py-24 sm:px-4 lg:px-6" aria-labelledby="kit-faq">
      <div class="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
        <div class="flex flex-col items-start">
          <Typography id="kit-faq" as="h2" variant="heading" size="large" weight="semibold" class="text-balance">{{ t("kit.landing.faqTitle") }}</Typography>
          <Typography as="p" variant="body" size="medium" color="muted" class="mt-4 max-w-sm text-pretty">
            <i18n-t keypath="kit.landing.supportNote" scope="global">
              <template #email>
                <a :href="`mailto:${KIT_SUPPORT_EMAIL}`" class="whitespace-nowrap text-primary underline underline-offset-4">{{ KIT_SUPPORT_EMAIL }}</a>
              </template>
            </i18n-t>
          </Typography>
          <NuxtLinkLocale :to="KIT_PRIVACY" class="mt-4 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">{{ t("kit.privacy.h1") }}</NuxtLinkLocale>
        </div>
        <Accordion v-model="openFaq" :items="faqItems" variant="separated">
          <template v-for="f in faq" :key="f.id" #[`item-${f.id}`]>
            <KitInlineText :text="f.a" />
          </template>
        </Accordion>
      </div>
    </section>

    <!-- Closing call -->
    <section class="px-3 pb-24 sm:px-4 lg:px-6" aria-labelledby="kit-cta">
      <SurfaceCard :framed="false" variant="soft" padding="none" class="relative mx-auto w-full max-w-7xl overflow-hidden">
        <div aria-hidden="true" class="kit-dot-grid pointer-events-none absolute inset-0" />
        <div class="relative flex flex-col items-center px-6 py-16 text-center sm:px-12 sm:py-20">
          <Typography id="kit-cta" as="h2" variant="heading" size="large" weight="semibold" align="center" class="max-w-2xl text-balance">{{ t("kit.landing.ctaTitle") }}</Typography>
          <Typography as="p" variant="body" size="medium" color="muted" align="center" class="mt-4 max-w-xl text-pretty">{{ t("kit.landing.ctaBody") }}</Typography>
          <div class="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Tooltip :content="t('kit.landing.tooltips.buy')">
              <Button as="a" color="primary" size="large" :href="KIT_BUY_URL" rel="nofollow noopener" :icon="ArrowRightIcon" icon-position="right">
                {{ t("kit.landing.ctaBuy") }}
              </Button>
            </Tooltip>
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
          </div>
          <Typography as="p" variant="body" size="small" color="muted" align="center" class="mt-6">
            <i18n-t keypath="kit.landing.termsNote" scope="global">
              <template #terms>
                <NuxtLinkLocale :to="KIT_TERMS" class="text-primary underline underline-offset-4">{{ t("kit.landing.termsLink") }}</NuxtLinkLocale>
              </template>
            </i18n-t>
            <NuxtLinkLocale :to="KIT_PRIVACY" class="ml-1 text-primary underline underline-offset-4">{{ t("kit.privacy.h1") }}</NuxtLinkLocale>
          </Typography>
        </div>
      </SurfaceCard>
    </section>
  </div>
</template>
