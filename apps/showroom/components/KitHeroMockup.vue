<script setup lang="ts">
/**
 * The product picture in the kit landing's hero, drawn in HTML so every word goes through i18n
 * (`kit.landing.hero.mock.*`) and it follows the page language and the light and dark themes.
 * The data is made up and matches the kit's demo: a workspace "Demo" and an invented person.
 * The canvas is 80em wide and `1em` is 1/80 of the box's width, so the whole picture scales with it.
 */
import {
  ArrowTrendingUpIcon,
  BuildingStorefrontIcon,
  Cog6ToothIcon,
  CreditCardIcon,
  GlobeAltIcon,
  HomeIcon,
  IdentificationIcon,
  MagnifyingGlassIcon,
  MapPinIcon,
  ShieldCheckIcon,
  UserPlusIcon,
  UsersIcon,
} from "@heroicons/vue/24/outline";
import { Avatar } from "mood-ui";
import { useI18n } from "vue-i18n";

const { t } = useI18n();
const m = (key: string, named?: Record<string, unknown>) => t(`kit.landing.hero.mock.${key}`, named ?? {});

const NAV = [
  { k: "home", i: HomeIcon, on: true },
  { k: "clients", i: IdentificationIcon },
] as const;
const ADMIN = [
  { k: "team", i: UsersIcon },
  { k: "branches", i: MapPinIcon },
  { k: "roles", i: ShieldCheckIcon },
  { k: "publicPage", i: GlobeAltIcon },
  { k: "settings", i: Cog6ToothIcon },
  { k: "subscription", i: CreditCardIcon },
] as const;
const PLAN = [
  { k: "members", of: "3 / 20", pct: 15 },
  { k: "branches", of: "3 / 5", pct: 60 },
] as const;
</script>

<template>
  <div class="kit-hero-mock" role="img" :aria-label="t('kit.landing.hero.imageAlt')">
    <div class="flex h-full w-full flex-col bg-background text-foreground" aria-hidden="true" inert>
      <div class="flex items-center justify-between border-b border-border px-[2em] py-[1.1em]">
        <div class="flex items-center gap-[0.8em] text-[1.6em] font-semibold">
          <BuildingStorefrontIcon class="size-[1.2em] text-primary" />
          {{ m("workspace") }}
        </div>
        <div class="flex items-center gap-[1.6em]">
          <div class="flex w-[22em] items-center gap-[0.8em] rounded-full border border-border px-[1.2em] py-[0.8em] text-[1.2em] text-muted-foreground">
            <MagnifyingGlassIcon class="size-[1.1em]" />
            {{ m("search") }}
          </div>
          <Avatar initials="AG" size="small" color="primary" />
        </div>
      </div>

      <div class="flex min-h-0 flex-1">
        <div class="w-[14.5em] shrink-0 border-r border-border px-[1em] py-[1.4em] text-[1.2em]">
          <p class="px-[0.8em] pb-[0.6em] text-[0.8em] uppercase tracking-wide text-muted-foreground">{{ m("nav.groupWorkspace") }}</p>
          <p
            v-for="n in NAV"
            :key="n.k"
            :class="['flex items-center gap-[0.8em] rounded-full px-[0.8em] py-[0.55em]', n.k === 'home' ? 'bg-primary/10 font-medium text-primary' : 'text-foreground']"
          >
            <component :is="n.i" class="size-[1.2em]" />{{ m(`nav.${n.k}`) }}
          </p>
          <p class="mt-[1.2em] px-[0.8em] pb-[0.6em] text-[0.8em] uppercase tracking-wide text-muted-foreground">{{ m("nav.groupAdmin") }}</p>
          <p v-for="n in ADMIN" :key="n.k" class="flex items-center gap-[0.8em] px-[0.8em] py-[0.55em] text-foreground">
            <component :is="n.i" class="size-[1.2em]" />{{ m(`nav.${n.k}`) }}
          </p>
        </div>

        <div class="min-w-0 flex-1 px-[2.4em] py-[1.8em]">
          <p class="text-[1.9em] font-semibold leading-tight">{{ m("welcome", { name: "Ana García" }) }}</p>
          <p class="mt-[0.3em] text-[1.2em] text-muted-foreground">{{ m("lead") }}</p>

          <div class="mt-[1.6em] grid grid-cols-2 gap-[1.2em]">
            <div v-for="c in ['team', 'branches', 'clients', 'newClients']" :key="c" class="rounded-[1.4em] border border-border bg-card p-[1.4em]">
              <p class="flex items-center gap-[0.7em] text-[1.2em] text-muted-foreground">
                <span class="flex size-[2em] items-center justify-center rounded-full bg-primary/10 text-primary">
                  <UsersIcon v-if="c === 'team'" class="size-[1.1em]" />
                  <MapPinIcon v-else-if="c === 'branches'" class="size-[1.1em]" />
                  <IdentificationIcon v-else-if="c === 'clients'" class="size-[1.1em]" />
                  <UserPlusIcon v-else class="size-[1.1em]" />
                </span>
                {{ m(`card.${c}.label`) }}
              </p>
              <p class="mt-[0.5em] text-[2.6em] font-semibold leading-none">{{ m(`card.${c}.value`) }}</p>
              <p class="mt-[0.7em] flex items-center gap-[0.6em] text-[1.1em] text-muted-foreground">
                <span v-if="c === 'newClients'" class="inline-flex items-center gap-[0.3em] rounded-full bg-success/15 px-[0.6em] py-[0.15em] text-foreground">
                  <ArrowTrendingUpIcon class="size-[1em]" />{{ m("card.newClients.delta") }}
                </span>
                {{ m(`card.${c}.note`) }}
              </p>
              <svg class="mt-[1em] h-[3.2em] w-full text-primary" viewBox="0 0 100 20" preserveAspectRatio="none">
                <path
                  :d="c === 'branches' ? 'M0 10 H100' : c === 'clients' ? 'M0 17 C30 15 60 14 80 12 S95 9 100 7' : c === 'team' ? 'M0 17 H88 C94 17 97 12 100 4' : 'M0 12 C8 10 14 15 22 12 S34 10 44 12 S60 14 70 11 S86 12 100 3'"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.4"
                  vector-effect="non-scaling-stroke"
                />
              </svg>
            </div>
          </div>

          <div class="mt-[1.2em] rounded-[1.4em] border border-border bg-card p-[1.4em] text-[1.2em]">
            <p class="font-semibold">{{ m("plan.title") }}</p>
            <p class="mt-[0.3em] text-muted-foreground">{{ m("plan.body") }}</p>
            <div v-for="p in PLAN" :key="p.k" class="mt-[1em]">
              <p class="flex justify-between"><span class="font-medium">{{ m(`nav.${p.k}`) }}</span><span class="text-muted-foreground">{{ p.of }}</span></p>
              <div class="mt-[0.4em] h-[0.5em] rounded-full bg-muted"><div class="h-full rounded-full bg-primary" :style="{ width: `${p.pct}%` }" /></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.kit-hero-mock {
  container-type: inline-size;
  width: 100%;
  height: 100%;
  overflow: hidden;
}
.kit-hero-mock > div {
  width: 100cqw;
  font-size: calc(100cqw / 80);
  height: calc(100cqw * 0.62);
}
</style>
