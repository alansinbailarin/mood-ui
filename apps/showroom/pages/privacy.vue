<script setup lang="ts">
/**
 * Privacy policy of the site, of buying Mood Kit and of the live demo. Written once per language (kit.privacy in the
 * locale files), linked next to the terms of sale. The OWNER comment in the template lists what is still open. It sits at
 * the site root because it covers mood-ui.com as a whole, so it uses the landing layout, without the docs sidebar.
 */
import { Typography } from "mood-ui";
import { useI18n } from "vue-i18n";
import { KIT_PRIVACY_IDS, KIT_PRIVACY_LINKS, KIT_SUPPORT_EMAIL } from "~/utils/kit-config";
import { KIT_LANDING, KIT_PRIVACY, KIT_TERMS } from "~/utils/kit-docs";

definePageMeta({ layout: "landing" });

const { t } = useI18n();
const localePath = useLocalePath();
const switchLocalePath = useSwitchLocalePath();
const site = useSiteConfig();

const title = t("kit.privacy.seo.title");
const description = t("kit.privacy.seo.description");
const url = site.url + localePath(KIT_PRIVACY);
const enUrl = site.url + switchLocalePath("en");

useSeoMeta({
  title,
  description,
  ogTitle: title,
  ogDescription: description,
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
defineOgImage("Default", { title, description, category: "Mood Kit" });
useSchemaOrg([
  { "@type": "WebPage", name: title, description, url },
  defineBreadcrumb({
    itemListElement: [
      { name: "mood-ui", item: site.url + localePath("/") },
      { name: t("kit.privacy.h1"), item: url },
    ],
  }),
]);

const linkClass = "text-primary underline underline-offset-4";
</script>

<template>
  <!--
    OWNER: points still open, none of them visible text; fill them in the locale files (kit.privacy) when decided.
    - Hosting: the policy says Vercel because the build preset is vercel-static. Confirm whether its access logs are kept.
    - Demo: provider sign-in stays off for now. If Google sign-in is turned on, describe the Google user data it reads (name,
      email, photo) and how it is used (Google's limited use rules) before it goes live.
    - Demo: the daily reset wipes the data but does not undo uploaded files (capped per person and hour). Confirm how uploads are deleted.
    - International transfers and children: not addressed, pending a lawyer's review.
    - When the policy changes, update the date in kit.privacy.changes.
  -->
  <div class="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 lg:py-16">
    <article class="flex flex-col gap-10 pb-16">
      <header class="flex flex-col gap-4">
        <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Typography variant="overline" size="medium" color="muted">Mood Kit</Typography>
          <NuxtLinkLocale :to="KIT_LANDING" class="text-xs text-muted-foreground hover:text-foreground underline underline-offset-4">
            {{ t("kit.privacy.backToKit") }}
          </NuxtLinkLocale>
        </div>
        <h1 class="text-3xl sm:text-4xl font-medium tracking-tight leading-[1.08]">{{ t("kit.privacy.h1") }}</h1>
        <p class="text-base text-muted-foreground leading-relaxed font-light">{{ t("kit.privacy.lead") }}</p>
      </header>

      <section v-for="id in KIT_PRIVACY_IDS" :key="id" class="flex flex-col gap-2" :aria-labelledby="`privacy-${id}`">
        <h2 :id="`privacy-${id}`" class="text-xl font-semibold tracking-tight">{{ t(`kit.privacy.${id}.title`) }}</h2>
        <i18n-t :keypath="`kit.privacy.${id}.body`" tag="p" scope="global" class="text-sm text-muted-foreground leading-relaxed">
          <template #email>
            <a :href="`mailto:${KIT_SUPPORT_EMAIL}`" class="whitespace-nowrap" :class="linkClass">{{ KIT_SUPPORT_EMAIL }}</a>
          </template>
          <template #polar>
            <a :href="KIT_PRIVACY_LINKS.polar" rel="noopener" :class="linkClass">Polar</a>
          </template>
          <template #github>
            <a :href="KIT_PRIVACY_LINKS.github" rel="noopener" :class="linkClass">GitHub</a>
          </template>
          <template #google>
            <a :href="KIT_PRIVACY_LINKS.google" rel="noopener" :class="linkClass">Google</a>
          </template>
        </i18n-t>
      </section>

      <p class="text-sm text-muted-foreground">
        <i18n-t keypath="kit.landing.termsNote" scope="global">
          <template #terms>
            <NuxtLinkLocale :to="KIT_TERMS" :class="linkClass">{{ t("kit.landing.termsLink") }}</NuxtLinkLocale>
          </template>
        </i18n-t>
      </p>
    </article>
  </div>
</template>
