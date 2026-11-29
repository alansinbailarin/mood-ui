<script setup lang="ts">
/**
 * The picture of each card on the kit landing, drawn in HTML so every word goes through i18n (`kit.landing.mock.<id>`)
 * and so it fits the card at any width. Everything inside is sized in em and the em follows the card's width (see
 * `.kit-in`), so the whole mockup scales as one piece and never gets cut. Corners come from the provider's radius through
 * `--k-r` and `--k-s`. Business names are made up and stay as they are.
 */
import { CheckCircleIcon, LockClosedIcon, MapPinIcon, SparklesIcon } from "@heroicons/vue/24/solid";
import { useI18n } from "vue-i18n";

const props = defineProps<{ id: string; label: string }>();
const { t } = useI18n();
const { mockVars } = useKitShape();
const m = (key: string, named?: Record<string, unknown>) => t(`kit.landing.mock.${props.id}.${key}`, named ?? {});
const mp = (key: string, n: number) => t(`kit.landing.mock.${props.id}.${key}`, { n }, n);

const INVOICES = [
  { n: "INV-1042", c: "Northwind Dental", a: "1,280.00", s: "paid" },
  { n: "INV-1041", c: "Harbor Fitness", a: "640.50", s: "sent" },
  { n: "INV-1040", c: "Lumen Studio", a: "2,315.00", s: "overdue" },
  { n: "INV-1039", c: "Cedar Clinic", a: "980.00", s: "paid" },
] as const;
</script>

<template>
  <div :class="['kit-stage', `kit-stage--${id}`]" :style="mockVars" role="img" :aria-label="label">
    <div :class="['kit-in', `kit-in--${id}`]" aria-hidden="true">
      <!-- Commands: the terminal and the table it made -->
      <template v-if="id === 'commands'">
        <div class="m-card m-term">
          <div class="m-bar"><i class="m-dot" /><i class="m-dot" /><i class="m-dot" /><span class="m-mono">~/my-saas</span></div>
          <div class="m-body m-mono">
            <p class="m-cmd"><b>$</b> php artisan kit:make-module Invoices --fields="number:string, amount:money, due_on:date, client:belongsTo(Clients)" --with=export,import</p>
            <p class="m-line"><CheckCircleIcon class="m-ok" />backend/packages/Invoices <span>{{ m("files", { n: 34 }) }}</span></p>
            <p class="m-line"><CheckCircleIcon class="m-ok" />frontend/layers/invoices <span>{{ m("files", { n: 19 }) }}</span></p>
            <p class="m-line"><CheckCircleIcon class="m-ok" />{{ m("tests") }} <span>{{ m("testsCount") }}</span></p>
            <p class="m-cmd m-soft"><b>$</b> php artisan kit:make-field Invoices paid_at:datetime? --after=amount</p>
            <p class="m-line m-soft"><CheckCircleIcon class="m-ok" />{{ m("made") }}</p>
          </div>
        </div>
        <div class="m-card m-inv">
          <div class="m-head"><strong>{{ m("title") }}</strong><span class="m-chip m-chip--primary">{{ m("new") }}</span></div>
          <div class="m-row m-th">
            <span>{{ m("number") }}</span><span>{{ m("client") }}</span><span class="m-r">{{ m("amount") }}</span><span>{{ m("status") }}</span>
          </div>
          <div v-for="(r, i) in INVOICES" :key="r.n" :class="['m-row', i === 3 && 'm-soft']">
            <b>{{ r.n }}</b><span class="m-cut">{{ r.c }}</span><span class="m-r">{{ r.a }}</span>
            <span :class="['m-chip', r.s === 'paid' ? 'm-chip--ok' : r.s === 'overdue' ? 'm-chip--bad' : 'm-chip--muted']">{{ m(r.s) }}</span>
          </div>
        </div>
      </template>

      <!-- Billing: two plans and the subscription -->
      <template v-else-if="id === 'payments'">
        <div class="m-plans">
          <div class="m-card m-plan m-tilt-l">
            <strong>Starter</strong>
            <span class="m-sub">{{ m("starterTag") }}</span>
            <p class="m-price"><b>$29</b> {{ m("month") }}</p>
            <span class="m-btn">{{ m("start") }}</span>
            <span class="m-note">{{ m("stripe") }}</span>
            <p class="m-feat"><CheckCircleIcon class="m-tick" />{{ m("members", { n: 5 }) }}</p>
            <p class="m-feat"><CheckCircleIcon class="m-tick" />{{ m("branch") }}</p>
          </div>
          <div class="m-card m-plan m-tilt-r">
            <strong>Growth</strong>
            <span class="m-sub">{{ m("growthTag") }}</span>
            <p class="m-price"><b>$89</b> {{ m("month") }}</p>
            <span class="m-btn">{{ m("start") }}</span>
            <span class="m-note">{{ m("stripe") }}</span>
            <p class="m-feat"><CheckCircleIcon class="m-tick" />{{ m("members", { n: 25 }) }}</p>
            <p class="m-feat"><CheckCircleIcon class="m-tick" />{{ m("branches", { n: 10 }) }}</p>
            <p class="m-feat"><CheckCircleIcon class="m-tick" />{{ m("unlimited") }}</p>
          </div>
        </div>
        <div class="m-card m-status"><span class="m-chip m-chip--ok">{{ m("active") }}</span>{{ m("renews") }}</div>
      </template>

      <!-- Roles: the team and the permissions per role -->
      <template v-else-if="id === 'roles'">
        <div class="m-card m-list">
          <div class="m-person"><span class="m-av">AG</span><b>Ana García</b><span class="m-chip m-chip--muted">{{ m("owner") }}</span></div>
          <div class="m-person"><span class="m-av">MR</span><b>Mario Ruiz</b><span class="m-chip m-chip--muted">{{ m("manager") }}</span></div>
          <div class="m-person"><span class="m-av">LS</span><b>Lucía Soto</b><span class="m-chip m-chip--muted">{{ m("staff") }}</span></div>
        </div>
        <div class="m-card m-perms">
          <div class="m-prow m-th"><span>{{ m("permission") }}</span><span>{{ m("owner") }}</span><span>{{ m("manager") }}</span><span>{{ m("staff") }}</span></div>
          <div class="m-prow"><span>{{ m("seeClients") }}</span><i class="m-sw is-on" /><i class="m-sw is-on" /><i class="m-sw is-on" /></div>
          <div class="m-prow"><span>{{ m("changeClients") }}</span><i class="m-sw is-on" /><i class="m-sw is-on" /><i class="m-sw" /></div>
          <div class="m-prow m-soft"><span>{{ m("invite") }}</span><i class="m-sw is-on" /><i class="m-sw is-on" /><i class="m-sw" /></div>
          <div class="m-prow m-softer"><span>{{ m("billing") }}</span><i class="m-sw is-on" /><i class="m-sw" /><i class="m-sw" /></div>
        </div>
      </template>

      <!-- Branches: the map and the list with hours -->
      <template v-else-if="id === 'branches'">
        <div class="m-map">
          <span class="m-pin" style="left: 4%; top: 12%"><MapPinIcon class="m-pinic" />{{ m("downtown") }}</span>
          <span class="m-pin" style="left: 46%; top: 42%"><MapPinIcon class="m-pinic" />{{ m("airport") }}</span>
          <span class="m-pin" style="left: 12%; top: 70%"><MapPinIcon class="m-pinic" />{{ m("north") }}</span>
        </div>
        <div class="m-card m-list m-over">
          <div class="m-place"><div><b>{{ m("downtown") }}</b><span>{{ m("hoursDowntown") }}</span></div><span class="m-chip m-chip--muted">{{ mp("people", 6) }}</span></div>
          <div class="m-place"><div><b>{{ m("airport") }}</b><span>{{ m("hoursAirport") }}</span></div><span class="m-chip m-chip--muted">{{ mp("people", 4) }}</span></div>
          <div class="m-place m-soft"><div><b>{{ m("north") }}</b><span>{{ m("hoursNorth") }}</span></div><span class="m-chip m-chip--muted">{{ mp("people", 3) }}</span></div>
        </div>
      </template>

      <!-- Public page: the pickers and the page they change -->
      <template v-else-if="id === 'public'">
        <div class="m-card m-picker">
          <span>{{ m("color") }}</span>
          <i class="m-sat" style="background: #2563eb" /><i class="m-sat is-on" style="background: #c026d3" /><i class="m-sat" style="background: #0d9488" /><i class="m-sat" style="background: #ea580c" />
          <span>{{ m("corners") }}</span>
          <i class="m-cor m-cor--0" /><i class="m-cor m-cor--1 is-on" /><i class="m-cor m-cor--2" />
        </div>
        <div class="m-card m-win">
          <div class="m-bar"><i class="m-dot" /><i class="m-dot" /><i class="m-dot" /><span class="m-mono">{{ m("domain") }}</span></div>
          <div class="m-body">
            <strong class="m-big">Northwind Dental</strong>
            <span class="m-sub">{{ m("tagline") }}</span>
            <span class="m-btn m-btn--brand">{{ m("book") }}</span>
            <div class="m-tiles"><i /><i /><i /></div>
          </div>
        </div>
      </template>

      <!-- AI add-on: question, answer with bars, an action to confirm -->
      <template v-else-if="id === 'ai'">
        <p class="m-bubble">{{ m("question") }}</p>
        <div class="m-card m-answer">
          <p class="m-says"><SparklesIcon class="m-spark" />{{ m("answer") }}</p>
          <div class="m-bar-row"><span>{{ m("downtown") }}</span><i style="--p: 100%" /><b>92</b></div>
          <div class="m-bar-row"><span>{{ m("airport") }}</span><i style="--p: 77%" /><b>71</b></div>
          <div class="m-bar-row"><span>{{ m("north") }}</span><i style="--p: 52%" /><b>48</b></div>
        </div>
        <div class="m-card m-ask m-soft">
          <p>{{ m("confirmText") }}</p>
          <div class="m-actions"><span>{{ m("later") }}</span><span class="m-btn">{{ m("confirm") }}</span></div>
        </div>
      </template>

      <!-- Multi-tenancy: three workspaces on their own subdomain, the switcher and the isolation check -->
      <template v-else-if="id === 'tenancy'">
        <div class="m-col m-col--ws">
        <div class="m-card m-win m-ws">
          <div class="m-bar"><i class="m-dot" /><i class="m-dot" /><i class="m-dot" /><span class="m-mono">{{ m("domainNorthwind") }}</span></div>
          <div class="m-body m-wsrow"><span class="m-logo" style="background: #2563eb">ND</span><div><b>Northwind Dental</b><span>{{ m("own") }}</span></div></div>
        </div>
        <div class="m-card m-win m-ws m-in1">
          <div class="m-bar"><i class="m-dot" /><i class="m-dot" /><i class="m-dot" /><span class="m-mono">{{ m("domainHarbor") }}</span></div>
          <div class="m-body m-wsrow"><span class="m-logo" style="background: #0d9488">HF</span><div><b>Harbor Fitness</b><span>{{ m("own") }}</span></div></div>
        </div>
        <div class="m-card m-win m-ws m-in2 m-soft">
          <div class="m-bar"><i class="m-dot" /><i class="m-dot" /><i class="m-dot" /><span class="m-mono">{{ m("domainLumen") }}</span></div>
          <div class="m-body m-wsrow"><span class="m-logo" style="background: #c026d3">LS</span><div><b>Lumen Studio</b><span>{{ m("own") }}</span></div></div>
        </div>
        <div class="m-card m-switch">
          <span class="m-sub">{{ m("yours") }}</span>
          <div class="m-opt is-on"><span class="m-logo m-logo--s" style="background: #2563eb">ND</span><b>Northwind Dental</b><i class="m-check">✓</i></div>
          <div class="m-opt"><span class="m-logo m-logo--s" style="background: #0d9488">HF</span><b>Harbor Fitness</b></div>
          <div class="m-opt"><span class="m-logo m-logo--s" style="background: #c026d3">LS</span><b>Lumen Studio</b></div>
        </div>
        </div>
        <div class="m-col">
        <div class="m-card m-term">
          <div class="m-bar"><i class="m-dot" /><i class="m-dot" /><i class="m-dot" /><span class="m-mono">~/my-saas</span></div>
          <div class="m-body m-mono">
            <p class="m-cmd"><b>$</b> php artisan tenancy:verify-rls</p>
            <p class="m-line"><CheckCircleIcon class="m-ok" />{{ m("verified") }}</p>
          </div>
        </div>
        <div class="m-stats">
          <div class="m-card m-stat"><b>100%</b><span>{{ m("rls") }}</span></div>
          <div class="m-card m-stat"><b>8,000+</b><span>{{ m("backend") }}</span></div>
          <div class="m-card m-stat m-soft"><b>4,400+</b><span>{{ m("frontend") }}</span></div>
          <div class="m-card m-stat m-soft"><b>97%</b><span>{{ m("coverage") }}</span></div>
        </div>
        </div>
      </template>

      <!-- Custom domains: the business's own address, verified, with its records and certificate -->
      <template v-else-if="id === 'domains'">
        <div class="m-card m-win">
          <div class="m-bar">
            <LockClosedIcon class="m-lock" />
            <span class="m-mono">reservas.tusalon.com</span>
            <span class="m-chip m-chip--ok m-end">{{ m("verified") }}</span>
          </div>
          <div class="m-body m-wsrow"><span class="m-logo" style="background: #c026d3">SA</span><div><b>{{ m("site") }}</b><span>{{ m("siteSub") }}</span></div></div>
        </div>
        <div class="m-card m-recs">
          <div class="m-head"><strong>{{ m("records") }}</strong></div>
          <div class="m-rec"><span class="m-chip m-chip--muted m-mono">CNAME</span><span class="m-mono m-cut">reservas</span><span class="m-mono m-cut m-sub">domains.tuapp.com</span><CheckCircleIcon class="m-ok" /></div>
          <div class="m-rec"><span class="m-chip m-chip--muted m-mono">TXT</span><span class="m-mono m-cut">_moodkit.reservas</span><span class="m-mono m-cut m-sub">mk-3f9a1c</span><CheckCircleIcon class="m-ok" /></div>
        </div>
        <p class="m-cert"><LockClosedIcon class="m-lock" />{{ m("cert") }}</p>
      </template>

      <!-- Platform admin: every workspace and the sign-in as a member -->
      <template v-else-if="id === 'admin'">
        <div class="m-card m-table">
          <div class="m-head"><strong>{{ m("title") }}</strong></div>
          <div class="m-trow m-th"><span>{{ m("workspace") }}</span><span>{{ m("plan") }}</span><span>{{ m("status") }}</span></div>
          <div class="m-trow"><b>Northwind Dental</b><span>Growth</span><span class="m-chip m-chip--ok">{{ m("active") }}</span></div>
          <div class="m-trow"><b>Harbor Fitness</b><span>Starter</span><span class="m-chip m-chip--muted">{{ m("trial") }}</span></div>
          <div class="m-trow"><b>Lumen Studio</b><span>Growth</span><span class="m-chip m-chip--ok">{{ m("active") }}</span></div>
          <div class="m-trow m-soft"><b>Cedar Clinic</b><span>Starter</span><span class="m-chip m-chip--bad">{{ m("pastDue") }}</span></div>
        </div>
        <div class="m-card m-signed"><span class="m-av">NW</span><span>{{ m("signedIn") }}</span><b>{{ m("leave") }}</b></div>
      </template>

    </div>
  </div>
</template>

<style scoped>
/* The stage: it is the container, so `cqw` is the card's own width. Its pattern fades toward the bottom. */
.kit-stage {
  container-type: inline-size;
  position: relative;
  isolation: isolate;
  flex: 1 1 auto;
  display: grid;
  place-items: center;
  padding: 1.75rem 0;
  overflow: hidden;
  --k-line: color-mix(in oklab, var(--border) 75%, transparent);
}
.kit-stage::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  mask-image: linear-gradient(to bottom, black 20%, transparent 95%);
}
.kit-stage--commands::before { background: radial-gradient(circle, var(--k-line) 1.5px, transparent 1.7px) 0 0 / 22px 22px; }
.kit-stage--payments::before { background: repeating-linear-gradient(135deg, var(--k-line) 0 1.5px, transparent 1.5px 16px); }
.kit-stage--roles::before { background: repeating-linear-gradient(135deg, var(--k-line) 0 1.5px, transparent 1.5px 14px); }
.kit-stage--branches::before { background: linear-gradient(var(--k-line) 1px, transparent 1px) 0 0 / 28px 28px, linear-gradient(90deg, var(--k-line) 1px, transparent 1px) 0 0 / 28px 28px; }
.kit-stage--public::before { background: linear-gradient(var(--k-line) 1.5px, transparent 1.5px) 0 0 / 36px 36px, linear-gradient(90deg, var(--k-line) 1.5px, transparent 1.5px) 0 0 / 36px 36px; }
.kit-stage--ai::before { background: radial-gradient(circle, var(--k-line) 1.5px, transparent 1.7px) 0 0 / 20px 20px; }
.kit-stage--tenancy::before { background: repeating-linear-gradient(45deg, var(--k-line) 0 1px, transparent 1px 14px), repeating-linear-gradient(135deg, var(--k-line) 0 1px, transparent 1px 14px); }
.kit-stage--admin::before { background: repeating-linear-gradient(0deg, var(--k-line) 0 2px, transparent 2px 14px); }
.kit-stage--domains::before { background: radial-gradient(circle, var(--k-line) 1.5px, transparent 1.7px) 0 0 / 18px 18px; }

/* The content: --w ems wide inside --n ems of card, so there is always (n - w) / 2 em of margin at each side. */
.kit-in {
  --n: 28;
  --w: 25;
  width: calc(var(--w) * 1em);
  max-width: 100%;
  font-size: min(calc(100cqw / var(--n)), 1.0625rem);
  line-height: 1.35;
  color: var(--foreground);
  display: flex;
  flex-direction: column;
  gap: 1em;
}
.kit-in--commands, .kit-in--tenancy { --n: 66; --w: 62; display: grid; grid-template-columns: 1.12fr 1fr; align-items: start; }
.kit-in--payments { --n: 30; --w: 27; }
.kit-in--roles { --n: 28; --w: 25; }
.kit-in--branches { --n: 28; --w: 25; gap: 0; }
.kit-in--public { --n: 30; --w: 27; }
.kit-in--ai { --n: 30; --w: 27; }
.kit-in--domains { --n: 28; --w: 25; }
.kit-in--admin { --n: 28; --w: 25; }
@container (max-width: 640px) {
  .kit-in--commands, .kit-in--tenancy { --n: 29; --w: 26; grid-template-columns: 1fr; }
}

/* Shared pieces */
.m-card { background: var(--background); border: 1px solid var(--border); border-radius: var(--k-r); overflow: hidden; }
.m-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
.m-soft { opacity: .55; }
.m-softer { opacity: .3; }
.m-sub, .m-note { color: var(--muted-foreground); }
.m-bar { display: flex; align-items: center; gap: .4em; padding: .7em .9em; border-bottom: 1px solid var(--border); font-size: .85em; color: var(--muted-foreground); }
.m-dot { width: .7em; height: .7em; border-radius: 50%; background: var(--muted); border: 1px solid var(--border); flex: none; }
.m-bar .m-mono { margin-left: .4em; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.m-body { padding: 1em; }
.m-chip { display: inline-flex; align-items: center; padding: .12em .6em; border-radius: var(--k-s); font-size: .8em; font-weight: 500; white-space: nowrap; }
.m-chip--ok { background: var(--success-subtle); color: var(--success); }
.m-chip--bad { background: var(--destructive-subtle); color: var(--destructive); }
.m-chip--muted { background: var(--muted); color: var(--foreground); }
.m-chip--primary { background: var(--primary-subtle); color: var(--primary); }
.m-btn { display: inline-flex; align-items: center; justify-content: center; padding: .5em 1em; border-radius: var(--k-s); background: var(--primary); color: var(--primary-foreground); font-size: .8em; font-weight: 600; text-align: center; }
.m-av { display: inline-flex; flex: none; align-items: center; justify-content: center; width: 2.2em; height: 2.2em; border-radius: var(--k-s); background: var(--primary-subtle); color: var(--primary); font-size: .8em; font-weight: 500; }
.m-logo { display: inline-flex; flex: none; align-items: center; justify-content: center; width: 2.6em; height: 2.6em; border-radius: var(--k-s); color: #fff; font-size: .85em; font-weight: 600; }
.m-logo--s { width: 1.9em; height: 1.9em; font-size: .7em; }
.m-ok { width: 1.15em; height: 1.15em; flex: none; color: var(--success); }
.m-tick { width: 1em; height: 1em; flex: none; color: var(--primary); }
.m-cut { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.m-r { text-align: right; }
.m-head { display: flex; align-items: center; justify-content: space-between; gap: .5em; padding: .9em 1em; border-bottom: 1px solid var(--border); }
.m-th { color: var(--muted-foreground); font-size: .85em; }
.m-big { font-size: 1.5em; line-height: 1.15; }

/* Commands */
.m-term .m-body { display: flex; flex-direction: column; gap: .7em; font-size: .85em; }
.m-term p { margin: 0; overflow-wrap: anywhere; }
.m-cmd b { color: var(--primary); font-weight: 400; margin-right: .5em; }
.m-line { display: flex; align-items: center; gap: .55em; color: var(--muted-foreground); }
.m-line span { color: var(--muted-foreground); opacity: .75; }
.m-inv { font-size: .95em; }
.m-inv .m-row { display: grid; grid-template-columns: 5.2em minmax(0, 1fr) 4.6em auto; align-items: center; gap: .6em; padding: .7em 1em; border-bottom: 1px solid var(--border); }
.m-inv .m-row:last-child { border-bottom: 0; }
.m-inv .m-th { border-top: 0; }

/* Billing */
.m-plans { display: grid; grid-template-columns: 1fr 1fr; gap: 1em; align-items: start; -webkit-mask-image: linear-gradient(to bottom, black 62%, transparent 100%); mask-image: linear-gradient(to bottom, black 62%, transparent 100%); }
.m-plan { display: flex; flex-direction: column; align-items: flex-start; gap: .35em; padding: 1.1em; }
.m-plan strong { font-size: 1.05em; }
.m-plan .m-sub { font-size: .8em; }
.m-price { margin: .5em 0 .3em; color: var(--muted-foreground); font-size: .8em; }
.m-price b { color: var(--foreground); font-size: 2.1em; line-height: 1; }
.m-plan .m-btn { align-self: stretch; }
.m-note { font-size: .65em; text-align: center; align-self: stretch; }
.m-feat { display: flex; align-items: center; gap: .45em; margin: 0; color: var(--muted-foreground); font-size: .85em; }
.m-tilt-l { transform: rotate(-1.5deg); }
.m-tilt-r { transform: rotate(1.2deg) translateY(1.1em); }
.m-status { display: flex; align-items: center; gap: .7em; align-self: flex-start; padding: .55em .9em .55em .6em; border-radius: var(--k-r); font-size: .9em; }

/* Roles */
.m-person { display: flex; align-items: center; gap: .8em; padding: .7em 1em; border-bottom: 1px solid var(--border); }
.m-person:last-child { border-bottom: 0; }
.m-person b { flex: 1; min-width: 0; }
.m-perms { -webkit-mask-image: linear-gradient(to bottom, black 55%, transparent 100%); mask-image: linear-gradient(to bottom, black 55%, transparent 100%); }
.m-prow { display: grid; grid-template-columns: minmax(0, 1fr) 4.4em 4.4em 4.4em; align-items: center; gap: .4em; padding: .75em 1em; border-bottom: 1px solid var(--border); font-size: .9em; }
.m-prow > span:not(:first-child) { text-align: center; }
.m-prow:not(.m-th) > span:first-child { color: var(--muted-foreground); }
.m-sw { justify-self: center; position: relative; width: 2.1em; height: 1.2em; border-radius: 999px; background: var(--muted-hover); }
.m-sw::after { content: ""; position: absolute; top: .15em; left: .15em; width: .9em; height: .9em; border-radius: 50%; background: #fff; }
.m-sw.is-on { background: var(--primary); }
.m-sw.is-on::after { left: 1.05em; }

/* Branches */
.m-map { position: relative; height: 9.5em; }
.m-pin { position: absolute; display: inline-flex; align-items: center; gap: .35em; padding: .3em .8em .3em .4em; border: 1px solid var(--border); border-radius: var(--k-s); background: var(--background); font-size: .9em; font-weight: 500; white-space: nowrap; }
.m-pinic { width: 1.1em; height: 1.1em; color: var(--primary); }
.m-over { margin-top: -1.2em; margin-left: 2em; position: relative; -webkit-mask-image: linear-gradient(to bottom, black 70%, transparent 100%); mask-image: linear-gradient(to bottom, black 70%, transparent 100%); }
.m-place { display: flex; align-items: center; justify-content: space-between; gap: .6em; padding: .8em 1em; border-bottom: 1px solid var(--border); }
.m-place:last-child { border-bottom: 0; }
.m-place div { display: flex; flex-direction: column; min-width: 0; }
.m-place div span { color: var(--muted-foreground); font-size: .8em; }

/* Public page */
.m-picker { display: flex; flex-wrap: wrap; align-items: center; gap: .6em; align-self: flex-start; padding: .65em 1em; border-radius: var(--k-r); font-size: .9em; color: var(--muted-foreground); }
.m-picker > span:nth-of-type(2) { margin-left: .6em; }
.m-sat { width: 1.5em; height: 1.5em; border-radius: 50%; }
.m-sat.is-on { outline: 2px solid var(--foreground); outline-offset: 2px; }
.m-cor { width: 1.4em; height: 1.4em; border: 2px solid var(--muted-foreground); opacity: .6; }
.m-cor--0 { border-radius: 0; }
.m-cor--1 { border-radius: .4em; }
.m-cor--2 { border-radius: 50%; }
.m-cor.is-on { opacity: 1; border-color: var(--foreground); }
.m-win .m-body { display: flex; flex-direction: column; align-items: flex-start; gap: .6em; padding: 1.2em; }
.m-btn--brand { padding: .6em 1.3em; font-size: .9em; }
.m-tiles { display: grid; grid-template-columns: repeat(3, 1fr); gap: .6em; align-self: stretch; margin-top: .6em; -webkit-mask-image: linear-gradient(to bottom, black, transparent); mask-image: linear-gradient(to bottom, black, transparent); }
.m-tiles i { height: 3.4em; border-radius: var(--k-s); background: var(--muted); }

/* AI add-on */
.m-bubble { align-self: flex-end; max-width: 82%; margin: 0; padding: .7em 1.1em; border-radius: var(--k-r); background: var(--primary); color: var(--primary-foreground); font-size: .95em; }
.m-answer { display: flex; flex-direction: column; gap: .6em; width: 88%; padding: 1em; }
.m-says { display: flex; align-items: center; gap: .5em; margin: 0 0 .2em; font-size: .95em; }
.m-spark { width: 1.2em; height: 1.2em; flex: none; color: var(--primary); }
.m-bar-row { display: grid; grid-template-columns: 5.6em minmax(0, 1fr) 1.8em; align-items: center; gap: .6em; font-size: .85em; }
.m-bar-row span { color: var(--muted-foreground); }
.m-bar-row i { display: block; height: .7em; width: var(--p); border-radius: var(--k-s); background: var(--primary); }
.m-ask { width: 88%; padding: 1em; -webkit-mask-image: linear-gradient(to bottom, black 55%, transparent 100%); mask-image: linear-gradient(to bottom, black 55%, transparent 100%); }
.m-ask p { margin: 0 0 .8em; font-size: .9em; font-weight: 600; }
.m-actions { display: flex; align-items: center; justify-content: flex-end; gap: 1em; font-size: .9em; color: var(--muted-foreground); }

/* Multi-tenancy and domains */
.m-col { display: flex; flex-direction: column; gap: 1em; min-width: 0; }
.m-col--ws { gap: .6em; }
.m-lock { width: 1em; height: 1em; flex: none; color: var(--success); }
.m-end { margin-left: auto; }
.m-recs .m-rec { display: grid; grid-template-columns: auto minmax(0, 1.25fr) minmax(0, 1fr) auto; align-items: center; gap: .6em; padding: .7em 1em; border-bottom: 1px solid var(--border); font-size: .85em; }
.m-recs .m-rec:last-child { border-bottom: 0; }
.m-cert { display: flex; align-items: center; gap: .5em; margin: 0; color: var(--muted-foreground); font-size: .85em; }
.m-ws { width: 100%; }
.m-in1 { width: calc(100% - 1.2em); margin-left: 1.2em; }
.m-in2 { width: calc(100% - 2.4em); margin-left: 2.4em; }
.m-ws .m-body { padding: .8em 1em; }
.m-win .m-body.m-wsrow { flex-direction: row; align-items: center; gap: .8em; padding: .8em 1em; }
.m-wsrow div { display: flex; flex-direction: column; min-width: 0; }
.m-wsrow div span { color: var(--muted-foreground); font-size: .85em; }
.m-switch { align-self: flex-end; width: 80%; margin-top: -2.2em; padding: .8em; position: relative; }
.m-switch > .m-sub { display: block; margin: 0 0 .4em .2em; font-size: .85em; }
.m-opt { display: flex; align-items: center; gap: .7em; padding: .45em .5em; border-radius: var(--k-s); font-size: .9em; }
.m-opt.is-on { background: var(--muted); }
.m-opt b { flex: 1; min-width: 0; }
.m-check { color: var(--primary); font-style: normal; }

/* Admin */
.m-trow { display: grid; grid-template-columns: minmax(0, 1fr) 4.2em 5em; align-items: center; gap: .6em; padding: .7em 1em; border-bottom: 1px solid var(--border); font-size: .9em; }
.m-trow > span:nth-child(2) { color: var(--muted-foreground); }
.m-table .m-trow:last-child { border-bottom: 0; }
.m-signed { display: flex; align-items: center; gap: .7em; padding: .6em .9em .6em .6em; font-size: .9em; }
.m-signed > span:nth-child(2) { flex: 1; min-width: 0; }
.m-signed b { color: var(--primary); font-weight: 600; }

/* Quality */
.m-stats { display: grid; grid-template-columns: 1fr 1fr; gap: .8em; -webkit-mask-image: linear-gradient(to bottom, black 60%, transparent 100%); mask-image: linear-gradient(to bottom, black 60%, transparent 100%); }
.m-stat { display: flex; flex-direction: column; gap: .2em; padding: 1em; }
.m-stat b { font-size: 1.8em; line-height: 1.1; }
.m-stat span { color: var(--muted-foreground); font-size: .8em; }
</style>
