<script setup lang="ts">
/**
 * Product page of Mood Kit AI, the paid add-on. Written once per language
 * (kit.ai in the locale files). The buy button needs KIT_AI_BUY_URL; until it is
 * set the page says "On sale soon" and the structured data has no Offer.
 * A static route, so it wins over the docs catch-all at /kit/[...slug].
 */
import { Button, Card, Typography } from "mood-ui";
import { ArrowRightIcon } from "@heroicons/vue/24/outline";
import { useI18n } from "vue-i18n";
import {
  KIT_AI_BUY_URL,
  KIT_AI_FAQ_IDS,
  KIT_AI_PATH,
  KIT_AI_PRICE_USD,
  KIT_AI_STEP_IDS,
  KIT_AI_WHAT_IDS,
} from "~/utils/kit-config";
import { KIT_LANDING, KIT_PRIVACY, KIT_TERMS, routeForSlug } from "~/utils/kit-docs";
import { findKitPage } from "~/utils/kit-nav";

const { t } = useI18n();
const localePath = useLocalePath();
const switchLocalePath = useSwitchLocalePath();
const router = useRouter();
const site = useSiteConfig();

const title = t("kit.ai.seo.title");
const description = t("kit.ai.seo.description");
const url = site.url + localePath(KIT_AI_PATH);
const enUrl = site.url + switchLocalePath("en");

useSeoMeta({
  title,
  description,
  ogTitle: title,
  ogDescription: description,
  ogType: "website",
  twitterTitle: title,
  twitterDescription: description,
});
// Each language has its own text, so each canonical is its own URL.
useHead({
  link: [
    { rel: "canonical", href: url },
    { rel: "alternate", hreflang: "en", href: enUrl },
    { rel: "alternate", hreflang: "es", href: site.url + switchLocalePath("es") },
    { rel: "alternate", hreflang: "x-default", href: enUrl },
  ],
});
defineOgImage("Default", { title: t("kit.ai.h1"), description, category: "Mood Kit AI" });

const faq = KIT_AI_FAQ_IDS.map((id) => ({
  id,
  q: t(`kit.ai.faq.${id}.q`),
  a: t(`kit.ai.faq.${id}.a`),
}));

// The install guide arrives through `pnpm kit:sync` once the kit release that has it is
// merged. Until then the page does not link to it, so the prerender has no dead link.
const GUIDE_SLUG = "guides/install-the-ai-add-on";
const guidePath = findKitPage(GUIDE_SLUG) ? routeForSlug(GUIDE_SLUG) : null;

useSchemaOrg([
  { "@type": "WebPage", name: title, description, url },
  {
    "@type": "Product",
    name: "Mood Kit AI",
    description,
    url,
    brand: { "@type": "Brand", name: "mood-ui" },
    ...(KIT_AI_BUY_URL
      ? {
          offers: {
            "@type": "Offer",
            url: KIT_AI_BUY_URL,
            priceCurrency: "USD",
            price: KIT_AI_PRICE_USD,
            availability: "https://schema.org/InStock",
          },
        }
      : {}),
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
      { name: "Mood Kit", item: site.url + localePath(KIT_LANDING) },
      { name: t("kit.ai.breadcrumb"), item: site.url + localePath(KIT_AI_PATH) },
      { name: "Mood Kit AI", item: url },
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
  <article class="flex flex-col gap-14 pb-16 max-w-4xl">
    <header class="flex flex-col gap-5">
      <div class="flex items-center gap-3">
        <Typography variant="overline" size="medium" color="muted">{{ t("kit.ai.overline") }}</Typography>
        <NuxtLinkLocale :to="KIT_LANDING" class="text-xs text-muted-foreground hover:text-foreground underline underline-offset-4">
          {{ t("kit.ai.backToKit") }}
        </NuxtLinkLocale>
      </div>
      <h1 class="text-3xl sm:text-4xl lg:text-5xl font-medium tracking-tight leading-[1.08]">{{ t("kit.ai.h1") }}</h1>
      <p class="text-base lg:text-lg text-muted-foreground leading-relaxed font-light max-w-3xl">{{ t("kit.ai.lead") }}</p>
      <div class="flex flex-wrap items-center gap-3 pt-1">
        <Button v-if="KIT_AI_BUY_URL" as="a" color="primary" size="large" :href="KIT_AI_BUY_URL" rel="nofollow noopener">
          {{ t("kit.ai.ctaBuy") }}
          <template #suffix><ArrowRightIcon class="size-5" /></template>
        </Button>
        <Button v-else color="primary" size="large" disabled>{{ t("kit.ai.ctaSoon") }}</Button>
        <Button
          v-if="guidePath"
          as="a"
          variant="ghost"
          size="large"
          :href="localePath(guidePath)"
          @click="go($event, guidePath)"
        >
          {{ t("kit.ai.ctaDocs") }}
        </Button>
      </div>
      <p class="text-sm text-foreground">{{ t("kit.ai.priceNote") }}</p>
      <p class="text-sm text-muted-foreground">{{ t("kit.ai.needsKit") }}</p>
    </header>

    <section class="flex flex-col gap-4" aria-labelledby="ai-what">
      <h2 id="ai-what" class="text-xl font-semibold tracking-tight">{{ t("kit.ai.whatTitle") }}</h2>
      <div class="grid gap-4 sm:grid-cols-2">
        <Card v-for="id in KIT_AI_WHAT_IDS" :key="id" variant="outlined" padding="large">
          <h3 class="text-base font-semibold mb-1.5">{{ t(`kit.ai.what.${id}.title`) }}</h3>
          <p class="text-sm text-muted-foreground leading-relaxed">{{ t(`kit.ai.what.${id}.text`) }}</p>
        </Card>
      </div>
    </section>

    <section class="flex flex-col gap-4" aria-labelledby="ai-steps">
      <h2 id="ai-steps" class="text-xl font-semibold tracking-tight">{{ t("kit.ai.stepsTitle") }}</h2>
      <ol class="flex flex-col gap-4 list-decimal pl-5 marker:text-muted-foreground">
        <li v-for="id in KIT_AI_STEP_IDS" :key="id" class="pl-1">
          <h3 class="text-base font-semibold">{{ t(`kit.ai.steps.${id}.title`) }}</h3>
          <pre
            v-if="id === 'install'"
            class="my-2 overflow-x-auto rounded-lg border border-border bg-muted px-4 py-3 text-sm"
          ><code>{{ t("kit.ai.installCommand") }}</code></pre>
          <p class="text-sm text-muted-foreground leading-relaxed">{{ t(`kit.ai.steps.${id}.text`) }}</p>
        </li>
      </ol>
    </section>

    <section class="flex flex-col gap-2" aria-labelledby="ai-privacy">
      <h2 id="ai-privacy" class="text-xl font-semibold tracking-tight">{{ t("kit.ai.privacyTitle") }}</h2>
      <p class="text-sm text-muted-foreground leading-relaxed">{{ t("kit.ai.privacy") }}</p>
    </section>

    <section class="flex flex-col gap-4" aria-labelledby="ai-faq">
      <h2 id="ai-faq" class="text-xl font-semibold tracking-tight">{{ t("kit.ai.faqTitle") }}</h2>
      <div class="flex flex-col gap-3">
        <details v-for="f in faq" :key="f.id" class="group rounded-xl border border-border bg-card px-4 py-3">
          <summary class="cursor-pointer text-sm font-medium list-none flex items-center justify-between gap-3">
            {{ f.q }}
            <span class="text-muted-foreground transition-transform group-open:rotate-45" aria-hidden="true">+</span>
          </summary>
          <p class="mt-2 text-sm text-muted-foreground leading-relaxed">{{ f.a }}</p>
        </details>
      </div>
    </section>

    <p class="text-sm text-muted-foreground">
      <i18n-t keypath="kit.ai.closing" scope="global">
        <template #kit>
          <NuxtLinkLocale :to="KIT_LANDING" class="text-primary underline underline-offset-4">{{ t("kit.ai.closingKit") }}</NuxtLinkLocale>
        </template>
        <template #terms>
          <NuxtLinkLocale :to="KIT_TERMS" class="text-primary underline underline-offset-4">{{ t("kit.ai.closingTerms") }}</NuxtLinkLocale>
        </template>
      </i18n-t>
      <NuxtLinkLocale :to="KIT_PRIVACY" class="ml-1 text-primary underline underline-offset-4">{{ t("kit.privacy.h1") }}</NuxtLinkLocale>
    </p>
  </article>
</template>
