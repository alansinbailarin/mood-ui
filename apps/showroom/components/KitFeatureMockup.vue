<script setup lang="ts">
/**
 * The picture of each card on the kit landing, drawn in HTML so every word goes through i18n (`kit.landing.mock.<id>`).
 * Business names are made up and stay as they are.
 *
 * One illustration system for every card:
 * - Stage: the same dot field on every card, faded toward the card's edges by one radial mask, over a faint primary glow.
 * - Canvas: drawn in rem on a fixed canvas (`--dw`, 28rem; 62rem for the wide cards above 720px) and scaled whole with
 *   `zoom` to the card's width, so type, spacing and the real mood-ui pieces (Badge, Avatar, Switch, Button) shrink
 *   together on a phone and nothing is cut or hidden.
 * - Depth: one main surface (a Card: `--card`, border, `--k-r`, `shadow-sm`) and at most two floating accents (a popover:
 *   `--popover`, border, `--k-f`, `shadow-lg`), the first on the main surface's bottom-right corner, the second on its
 *   top-left, both overlapping it by `--ov` and standing out of it by `--out`.
 * - Accent: exactly one element per picture in the primary colour, with the same halo, telling the card's point;
 *   everything else is neutral (foreground, muted, border), statuses included.
 * - Type: one scale for all, `.t-h` titles, `.t-b` rows, `.t-m` meta and mono, `.t-fig` figures; rows pad .625rem .875rem.
 * Light and dark come from the provider's tokens; corners from its radius through `--k-r`, `--k-f` and `--k-s`.
 *
 * One motion system for every card (each picture plays ONE short product story, 3 to 6 s):
 * - Trigger: an IntersectionObserver sets `data-play="run"` on the stage when at least 45% of it is on screen and removes it when it
 *   leaves, so each entry plays the story once and the picture rests on its final frame. The final frame IS the static picture:
 *   every animation only declares its `from` keyframe and uses `backwards` fill, so no JS, no observer or reduced motion shows today's still.
 * - Tokens: one ease (`--k-ease`, mood-ui's `--ease-standard`), steps of 150 to 500 ms, staggers of 60 to 120 ms. Only `opacity`, `translate`,
 *   `scale` and `clip-path` move (no layout, GPU friendly); `translate` and `scale` are the individual properties so they stack on the
 *   `transform` some pieces already carry. Typing is a `clip-path` wipe in `steps(n)` over the translated string (`--n` characters, `--d` ms, `--at` ms).
 * - Rules: one accent per picture, as above; every animated word comes from i18n; `prefers-reduced-motion: reduce` turns it all off.
 *   Animations never change the box of anything (CLS 0, no overflow). The only scripted piece is the roles switch, flipped through mood-ui's own transition.
 */
import { Avatar, Badge, Button, OTPInput, Switch } from "mood-ui";
import { CheckIcon } from "@heroicons/vue/20/solid";
import { CheckCircleIcon, FingerPrintIcon, LockClosedIcon, MapPinIcon, SparklesIcon } from "@heroicons/vue/24/solid";
import { useI18n } from "vue-i18n";
import { onBeforeUnmount, onMounted, ref } from "vue";

const props = defineProps<{ id: string; label: string }>();
const { t } = useI18n();
const { mockVars } = useKitShape();
const m = (key: string, named?: Record<string, unknown>) => t(`kit.landing.mock.${props.id}.${key}`, named ?? {});
const mp = (key: string, n: number) => t(`kit.landing.mock.${props.id}.${key}`, { n }, n);

const root = ref<HTMLElement | null>(null);
const play = ref(false);
const accOn = ref(true); // roles: the accent switch, turned on in the story
const DIGITS = "462817";
const code = ref(DIGITS); // sign-in: the two-factor code, typed digit by digit in the story
let io: IntersectionObserver | null = null;
let flip: ReturnType<typeof setTimeout> | undefined;
let typing: ReturnType<typeof setTimeout>[] = [];
onMounted(() => {
  if (!root.value || !("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  io = new IntersectionObserver(
    ([e]) => {
      clearTimeout(flip);
      play.value = !!e?.isIntersecting;
      accOn.value = true;
      typing.forEach(clearTimeout);
      typing = [];
      code.value = DIGITS;
      if (play.value && props.id === "signin") {
        code.value = "";
        [...DIGITS].forEach((_, i) => typing.push(setTimeout(() => (code.value = DIGITS.slice(0, i + 1)), 3300 + i * 200)));
      }
      if (play.value && props.id === "roles") {
        accOn.value = false;
        flip = setTimeout(() => (accOn.value = true), 1500);
      }
    },
    { threshold: 0.45 },
  );
  io.observe(root.value);
});
onBeforeUnmount(() => {
  io?.disconnect();
  clearTimeout(flip);
  typing.forEach(clearTimeout);
});

const WIDE = ["tenancy", "signin", "agent", "tours"];
// The provider marks the kit draws on its own sign-in page (Simple Icons, CC0; Microsoft's four squares drawn there).
const PROVIDERS = [
  { n: "Google", d: "M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z" },
  { n: "Microsoft", d: "M1 1h10v10H1zM13 1h10v10H13zM1 13h10v10H1zM13 13h10v10H13z" },
  { n: "Apple", d: "M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" },
  { n: "GitHub", d: "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" },
] as const;
const INVOICES = [
  { n: "INV-1042", c: "Northwind Dental", a: "1,280.00", s: "paid" },
  { n: "INV-1041", c: "Harbor Fitness", a: "640.50", s: "sent" },
  { n: "INV-1040", c: "Lumen Studio", a: "2,315.00", s: "overdue" },
] as const;
const WORKSPACES = [
  { i: "ND", n: "Northwind Dental", d: "domainNorthwind" },
  { i: "HF", n: "Harbor Fitness", d: "domainHarbor" },
  { i: "LS", n: "Lumen Studio", d: "domainLumen" },
] as const;
const CLIENTS = [
  { i: "CR", n: "Carla Ríos", e: "carla@mail.com" },
  { i: "JM", n: "Jorge Méndez", e: "jorge@mail.com" },
  { i: "SP", n: "Sofía Peña", e: "sofia@mail.com" },
  { i: "DL", n: "Diego Luna", e: "diego@mail.com" },
] as const;
</script>

<template>
  <div ref="root" class="kit-stage" :data-play="play ? 'run' : undefined" :style="mockVars" role="img" :aria-label="label">
    <div :class="['kit-in', `kit-in--${id}`, WIDE.includes(id) && 'kit-in--wide']" aria-hidden="true" inert>
      <!-- Multi-tenancy: the workspace on its subdomain, the isolation check, the switcher between workspaces -->
      <template v-if="id === 'tenancy'">
        <div class="m-float m-float--tl m-win m-ws">
          <div class="m-chrome"><i /><i /><i /><span class="t-m m-mono">{{ m("domainNorthwind") }}</span></div>
          <div class="m-pad m-who">
            <Avatar initials="ND" size="medium" />
            <div class="m-two"><b class="t-h">Northwind Dental</b><span class="t-m">{{ m("own") }}</span></div>
          </div>
        </div>
        <div class="m-main m-term">
          <div class="m-chrome"><i /><i /><i /><span class="t-m m-mono">~/my-saas</span></div>
          <div class="m-pad m-lines m-mono">
            <p class="m-cmd"><b>$</b> php artisan tenancy:verify-rls</p>
            <p class="m-acc-line"><CheckCircleIcon class="m-ico" />{{ m("verified") }}</p>
            <p class="m-cmd"><b>$</b> php artisan test</p>
            <p class="m-out"><CheckIcon class="m-ico" />{{ m("passed", { n: "9,300+" }) }}</p>
            <p class="m-cmd"><b>$</b><i class="m-caret" /></p>
          </div>
        </div>
        <div class="m-float m-float--br m-switcher">
          <p class="t-m m-cap">{{ m("yours") }}</p>
          <div v-for="(w, i) in WORKSPACES" :key="w.i" :class="['m-opt', i === 0 && 'is-on']">
            <Avatar :initials="w.i" size="xsmall" />
            <div class="m-two"><b class="t-b">{{ w.n }}</b><span class="t-m m-mono">{{ m(w.d) }}</span></div>
            <CheckIcon v-if="i === 0" class="m-ico" />
          </div>
        </div>
      </template>

      <!-- Billing: two plans on Stripe and the subscription they turn into -->
      <template v-else-if="id === 'payments'">
        <div class="m-main">
          <div class="m-head"><b class="t-h">{{ m("plans") }}</b><span class="t-m">{{ m("stripe") }}</span></div>
          <div class="m-plans">
            <div class="m-plan">
              <b class="t-h">Starter</b>
              <span class="t-m">{{ m("starterTag") }}</span>
              <p class="m-price"><b class="t-fig">$29</b><span class="t-m">{{ m("month") }}</span></p>
              <Button size="xs" variant="outline" full-width>{{ m("trial") }}</Button>
              <p class="m-feat t-b"><CheckIcon class="m-ico" />{{ m("members", { n: 5 }) }}</p>
              <p class="m-feat t-b"><CheckIcon class="m-ico" />{{ m("branch") }}</p>
            </div>
            <div class="m-plan">
              <b class="t-h">Growth</b>
              <span class="t-m">{{ m("growthTag") }}</span>
              <p class="m-price"><b class="t-fig">$89</b><span class="t-m">{{ m("month") }}</span></p>
              <Button size="xs" full-width>{{ m("trial") }}</Button>
              <p class="m-feat t-b"><CheckIcon class="m-ico" />{{ m("members", { n: 25 }) }}</p>
              <p class="m-feat t-b"><CheckIcon class="m-ico" />{{ m("branches", { n: 10 }) }}</p>
            </div>
          </div>
        </div>
        <div class="m-float m-float--br m-pad m-subs">
          <span class="t-m">{{ m("subscription") }}</span>
          <div class="m-row-in">
            <span class="m-flip">
              <Badge size="small" variant="outline" class="m-was">{{ m("pending") }}</Badge>
              <Badge color="primary" variant="solid" size="small" :icon="CheckCircleIcon" class="m-acc m-now">{{ m("active") }}</Badge>
            </span>
            <span class="t-b">{{ m("renews") }}</span>
          </div>
        </div>
      </template>

      <!-- Commands: one command and the module it made -->
      <template v-else-if="id === 'commands'">
        <div class="m-main m-term">
          <div class="m-chrome"><i /><i /><i /><span class="t-m m-mono">~/my-saas</span></div>
          <div class="m-pad m-lines m-mono">
            <p class="m-cmd"><b>$</b> <em class="m-ty" style="--n: 38; --d: 560ms; --at: 0ms">php artisan kit:make-module Invoices \</em><span class="m-ty" style="--n: 27; --d: 420ms; --at: 600ms">--es="factura,facturas,f" \</span><span class="m-ty" style="--n: 104; --d: 900ms; --at: 1060ms">--fields="number:string:es=Folio, amount:money:es=Monto, due_on:date:es=Vence, client:belongsTo(Clients):es=Cliente" \</span><span class="m-ty" style="--n: 20; --d: 320ms; --at: 2000ms">--with=export,import</span></p>
            <p class="m-out"><CheckIcon class="m-ico" />backend/packages/Invoices <span>{{ m("files", { n: 97 }) }}</span></p>
            <p class="m-out"><CheckIcon class="m-ico" />frontend/layers/invoices <span>{{ m("files", { n: 48 }) }}</span></p>
            <p class="m-out"><CheckIcon class="m-ico" />{{ m("tests") }} <span>{{ m("testsCount") }}</span></p>
            <p class="m-acc-line"><CheckCircleIcon class="m-ico" />{{ m("done") }}</p>
            <p class="m-cmd"><b>$</b><i class="m-caret" /></p>
          </div>
        </div>
        <div class="m-float m-float--br m-inv">
          <div class="m-head"><b class="t-h">{{ m("title") }}</b><Badge size="small">{{ m("new") }}</Badge></div>
          <div v-for="r in INVOICES" :key="r.n" class="m-row m-inv-row t-b">
            <span class="m-mono t-m">{{ r.n }}</span><span class="m-cut">{{ r.c }}</span><span class="m-num">{{ r.a }}</span>
            <Badge size="xsmall" :variant="r.s === 'sent' ? 'outline' : 'subtle'">{{ m(r.s) }}</Badge>
          </div>
        </div>
      </template>

      <!-- Guided tours: the page under a scrim, one part cut out of it and the tour's card under it -->
      <div v-else-if="id === 'tours'" class="m-comp m-comp--tours">
        <div class="m-main m-win m-app">
          <div class="m-chrome"><i /><i /><i /><span class="t-m m-mono">{{ m("domain") }}</span></div>
          <div class="m-app-body">
            <aside class="m-side">
              <div class="m-side-ws"><Avatar initials="ND" size="xsmall" /><b class="t-b">Northwind Dental</b></div>
              <span class="t-b">{{ m("navHome") }}</span>
              <span class="t-b is-on">{{ m("navClients") }}</span>
              <span class="t-b">{{ m("navTeam") }}</span>
              <span class="t-b">{{ m("navSettings") }}</span>
            </aside>
            <div class="m-page">
              <div class="m-page-head">
                <div class="m-two"><b class="t-h">{{ m("title") }}</b><span class="t-m">{{ m("count") }}</span></div>
                <div class="m-actions">
                  <Button size="xs" variant="outline" class="m-only-wide">{{ m("import") }}</Button>
                  <span class="m-cutout"><Button size="xs">{{ m("new") }}</Button></span>
                </div>
              </div>
              <div v-for="c in CLIENTS" :key="c.i" class="m-row m-client">
                <Avatar :initials="c.i" size="xsmall" />
                <b class="t-b m-cut">{{ c.n }}</b>
                <span class="t-m m-cut">{{ c.e }}</span>
              </div>
            </div>
          </div>
          <i class="m-scrim" />
        </div>
        <div class="m-float m-tour">
          <div class="m-tour-top"><span class="t-m">{{ m("step") }}</span><span class="m-steps"><i /><i class="is-on" /><i /><i /></span></div>
          <b class="t-h">{{ m("cardTitle") }}</b>
          <p class="t-b m-soft-text">{{ m("cardText") }}</p>
          <div class="m-tour-foot">
            <Button size="xs" variant="ghost">{{ m("back") }}</Button>
            <Button size="xs">{{ m("next") }}</Button>
          </div>
        </div>
      </div>

      <!-- Custom domains: the business's own address, verified, with its records and certificate -->
      <template v-else-if="id === 'domains'">
        <div class="m-main m-win">
          <div class="m-chrome">
            <LockClosedIcon class="m-ico m-lock" />
            <span class="t-m m-mono m-url">reservas.tusalon.com</span>
            <Badge size="xsmall" variant="outline" class="m-wait">{{ m("waiting") }}</Badge>
            <Badge color="primary" variant="solid" size="xsmall" :icon="LockClosedIcon" class="m-acc m-end">{{ m("verified") }}</Badge>
          </div>
          <div class="m-pad m-who">
            <Avatar initials="SA" size="medium" />
            <div class="m-two"><b class="t-h">{{ m("site") }}</b><span class="t-m">{{ m("siteSub") }}</span></div>
          </div>
          <div class="m-skel"><i style="--w: 88%" /><i style="--w: 70%" /></div>
        </div>
        <div class="m-float m-float--br m-recs">
          <div class="m-head"><b class="t-h">{{ m("records") }}</b></div>
          <div class="m-row m-rec">
            <Badge size="xsmall" variant="outline" class="m-mono">CNAME</Badge><span class="t-m m-mono m-cut">reservas</span><CheckIcon class="m-ico" />
          </div>
          <div class="m-row m-rec">
            <Badge size="xsmall" variant="outline" class="m-mono">TXT</Badge><span class="t-m m-mono m-cut">_moodkit.reservas</span><CheckIcon class="m-ico" />
          </div>
          <p class="m-foot t-m"><LockClosedIcon class="m-ico" />{{ m("cert") }}</p>
        </div>
      </template>

      <!-- Coding agent: a request in plain words, then the kit's tools called one after the other, the checks passing -->
      <template v-else-if="id === 'agent'">
        <div class="m-main m-win">
          <div class="m-chrome"><i /><i /><i /><span class="t-m m-mono">claude</span></div>
          <div class="m-pad m-who m-prompt">
            <Avatar initials="MR" size="medium" />
            <div class="m-two"><span class="t-m">{{ m("you") }}</span><p class="t-b">{{ m("prompt") }}</p></div>
          </div>
          <div class="m-skel"><i style="--w: 84%" /><i style="--w: 52%" /></div>
        </div>
        <div class="m-float m-float--br m-tools">
          <div class="m-row m-tool" style="--d: 900ms">
            <span class="t-m m-mono">make_module</span><span class="t-b m-cut">{{ m("made") }}</span><CheckIcon class="m-ico" />
          </div>
          <div class="m-row m-tool" style="--d: 1500ms">
            <span class="t-m m-mono">migrate</span><span class="t-b m-cut">{{ m("migrated") }}</span><CheckIcon class="m-ico" />
          </div>
          <div class="m-row m-tool" style="--d: 2100ms">
            <span class="t-m m-mono">run_checks</span><span class="t-b m-cut">{{ m("checked") }}</span>
            <Badge color="primary" variant="solid" size="xsmall" class="m-pop">{{ m("passed") }}</Badge>
          </div>
        </div>
      </template>

      <!-- Platform admin: every workspace, and the note of signing in as one of its members -->
      <template v-else-if="id === 'admin'">
        <div class="m-main">
          <div class="m-head"><b class="t-h">{{ m("title") }}</b></div>
          <div class="m-row m-trow m-th t-m"><span>{{ m("workspace") }}</span><span>{{ m("plan") }}</span><span>{{ m("status") }}</span></div>
          <div class="m-row m-trow t-b"><b>Northwind Dental</b><span>Growth</span><Badge size="xsmall">{{ m("active") }}</Badge></div>
          <div class="m-row m-trow t-b"><b>Harbor Fitness</b><span>Starter</span><Badge size="xsmall" variant="outline">{{ m("trial") }}</Badge></div>
          <div class="m-row m-trow t-b"><b>Lumen Studio</b><span>Growth</span><Badge size="xsmall">{{ m("active") }}</Badge></div>
          <div class="m-row m-trow t-b"><b>Cedar Clinic</b><span>Starter</span><Badge size="xsmall" variant="outline">{{ m("pastDue") }}</Badge></div>
          <div class="m-row m-trow m-ghost"><i style="--w: 70%" /><i style="--w: 60%" /><i style="--w: 80%" /></div>
        </div>
        <div class="m-float m-float--br m-pad m-signed m-acc-surface">
          <Avatar initials="ND" size="small" color="primary" />
          <span class="t-b">{{ m("signedIn") }}</span>
          <Button size="xs" variant="outline">{{ m("leave") }}</Button>
        </div>
      </template>

      <!-- Roles: the team, and one permission turned on for one role -->
      <template v-else-if="id === 'roles'">
        <div class="m-main m-perms">
          <div class="m-row m-prow m-th t-m"><span>{{ m("permission") }}</span><span>{{ m("owner") }}</span><span>{{ m("manager") }}</span><span>{{ m("staff") }}</span></div>
          <div v-for="(r, i) in [['seeClients', 1, 1, 1], ['changeClients', 1, 1, 0], ['invite', 1, 2, 0], ['billing', 1, 0, 0]]" :key="i" class="m-row m-prow">
            <span class="t-b">{{ m(r[0] as string) }}</span>
            <span v-for="k in [1, 2, 3]" :key="k" :class="['m-sw', r[k] === 2 && 'm-acc-pill']">
              <Switch :model-value="r[k] === 2 ? accOn : r[k] !== 0" size="small" :color="r[k] === 2 ? 'primary' : 'default'" :aria-label="m(r[0] as string)" />
            </span>
          </div>
          <div class="m-row m-prow m-ghost"><i style="--w: 60%" /><i style="--w: 2.25rem" /><i style="--w: 2.25rem" /><i style="--w: 2.25rem" /></div>
        </div>
        <div class="m-float m-float--br m-team">
          <div v-for="p in [{ i: 'AG', n: 'Ana García', r: 'owner' }, { i: 'MR', n: 'Mario Ruiz', r: 'manager' }, { i: 'LS', n: 'Lucía Soto', r: 'staff' }]" :key="p.i" class="m-row m-person">
            <Avatar :initials="p.i" size="xsmall" /><b class="t-b m-cut">{{ p.n }}</b><Badge size="xsmall">{{ m(p.r) }}</Badge>
          </div>
        </div>
      </template>

      <!-- Public page: the page a business builds, and the pickers that change it -->
      <template v-else-if="id === 'public'">
        <div class="m-main m-win">
          <div class="m-chrome"><i /><i /><i /><span class="t-m m-mono">{{ m("domain") }}</span></div>
          <div class="m-pad m-hero">
            <Avatar initials="ND" size="small" />
            <b class="t-big">Northwind Dental</b>
            <span class="t-b m-soft-text">{{ m("tagline") }}</span>
            <Button size="small" color="primary" class="m-acc">{{ m("book") }}</Button>
          </div>
          <div class="m-tiles"><i /><i /><i /></div>
        </div>
        <div class="m-float m-float--br m-pad m-picker">
          <div class="m-pick"><span class="t-m">{{ m("color") }}</span><i class="m-sat is-on" /><i class="m-sat" style="--h: 160" /><i class="m-sat" style="--h: 330" /><i class="m-sat" style="--h: 50" /></div>
          <div class="m-pick"><span class="t-m">{{ m("corners") }}</span><i class="m-cor" style="--c: 0" /><i class="m-cor is-on" style="--c: .35rem" /><i class="m-cor" style="--c: 999px" /></div>
        </div>
      </template>

      <!-- Sign-in: the workspace's sign-in with its providers, a passkey, and the two-factor code filling in -->
      <template v-else-if="id === 'signin'">
        <div class="m-float m-float--tl m-twofa">
          <div class="m-two"><b class="t-h">{{ m("twofaTitle") }}</b><span class="t-m">{{ m("twofaSub") }}</span></div>
          <OTPInput :model-value="code" size="small" readonly :aria-label="m('twofaTitle')" />
          <p class="t-b m-acc-line m-ok"><CheckCircleIcon class="m-ico" />{{ m("verified") }}</p>
        </div>
        <div class="m-main m-win m-si">
          <div class="m-chrome"><i /><i /><i /><span class="t-m m-mono">{{ m("domain") }}</span></div>
          <div class="m-si-head">
            <Avatar initials="ND" size="medium" />
            <b class="t-h">{{ m("title") }}</b>
            <span class="t-m">Northwind Dental</span>
          </div>
          <div class="m-si-body">
            <span class="t-m">{{ m("with") }}</span>
            <div class="m-si-prov">
              <Button v-for="p in PROVIDERS" :key="p.n" size="xs" variant="outline" full-width>
                <svg class="m-mark" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path :d="p.d" /></svg>{{ p.n }}
              </Button>
            </div>
            <p class="m-or t-m"><i />{{ m("or") }}<i /></p>
            <div class="m-si-field t-b">ana@northwind.com</div>
            <Button size="xs" variant="outline" full-width>{{ m("sendCode") }}</Button>
          </div>
        </div>
        <div class="m-float m-float--br m-pass">
          <span class="m-tile"><FingerPrintIcon class="m-ico" /></span>
          <div class="m-two"><b class="t-b">{{ m("passkeyTitle") }}</b><span class="t-m">{{ m("passkeySub") }}</span></div>
          <CheckIcon class="m-ico" />
        </div>
      </template>

      <!-- Branches: the map with the branches, and the list with their hours -->
      <template v-else-if="id === 'branches'">
        <div class="m-main m-map">
          <svg class="m-roads" viewBox="0 0 368 176" preserveAspectRatio="none">
            <path d="M0 52 C 90 40, 170 70, 368 44" /><path d="M0 128 C 120 118, 220 150, 368 120" />
            <path d="M96 0 C 104 60, 84 120, 102 176" /><path d="M250 0 C 236 70, 262 120, 244 176" />
          </svg>
          <span class="m-pin m-pin--on" style="left: 14%; top: 16%"><MapPinIcon class="m-ico" />{{ m("downtown") }}</span>
          <span class="m-pin" style="left: 54%; top: 34%"><MapPinIcon class="m-ico" />{{ m("airport") }}</span>
          <span class="m-pin" style="left: 8%; top: 58%"><MapPinIcon class="m-ico" />{{ m("north") }}</span>
        </div>
        <div class="m-float m-float--br m-places">
          <div v-for="b in [['downtown', 'hoursDowntown', 6], ['airport', 'hoursAirport', 4], ['north', 'hoursNorth', 3]]" :key="b[0]" class="m-row m-place">
            <div class="m-two"><b class="t-b">{{ m(b[0] as string) }}</b><span class="t-m">{{ m(b[1] as string) }}</span></div>
            <Badge size="xsmall" class="m-none">{{ mp("people", b[2] as number) }}</Badge>
          </div>
        </div>
      </template>

      <!-- AI add-on: a question, the answer with bars, and an action waiting for the person's yes -->
      <template v-else-if="id === 'ai'">
        <div class="m-main m-pad m-chat">
          <p class="m-bubble t-b">{{ m("question") }}</p>
          <p class="m-says t-b"><SparklesIcon class="m-ico" /><span class="m-ty" :style="`--n: ${m('answer').length}; --d: ${Math.min(m('answer').length * 26, 1400)}ms; --at: 900ms`">{{ m("answer") }}</span></p>
          <div class="m-bars t-m">
            <span>{{ m("downtown") }}</span><i style="--p: 100%" /><b>92</b>
            <span>{{ m("airport") }}</span><i style="--p: 77%" /><b>71</b>
            <span>{{ m("north") }}</span><i style="--p: 52%" /><b>48</b>
          </div>
          <i class="m-input" />
        </div>
        <div class="m-float m-float--br m-pad m-ask">
          <b class="t-b">{{ m("confirmText") }}</b>
          <div class="m-ask-foot">
            <Button size="xs" variant="ghost">{{ m("later") }}</Button>
            <Button size="xs" color="primary" class="m-acc">{{ m("confirm") }}</Button>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
/* ── Stage: the container, the same dot field and glow on every card ── */
.kit-stage {
  container-type: inline-size;
  position: relative;
  isolation: isolate;
  flex: 1 1 auto;
  display: grid;
  place-items: center;
  overflow: hidden;
  --k-dot: color-mix(in oklab, var(--foreground) 15%, transparent);
  --k-glow: color-mix(in oklab, var(--primary) 7%, transparent);
  --k-halo: 0 0 0 3px color-mix(in oklab, var(--primary) 22%, transparent);
  --ov: 2.25rem;
  --out: 2rem;
  --k-ease: var(--ease-standard, cubic-bezier(.2, 0, 0, 1));
  --row: 2.8rem;
}
.kit-stage::before,
.kit-stage::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
}
.kit-stage::before {
  background: radial-gradient(circle, var(--k-dot) 1px, transparent 1.4px) 50% 50% / 16px 16px;
  -webkit-mask-image: radial-gradient(ellipse 70% 72% at 50% 46%, #000 35%, transparent 88%);
  mask-image: radial-gradient(ellipse 70% 72% at 50% 46%, #000 35%, transparent 88%);
}
.kit-stage::after {
  background: radial-gradient(ellipse 48% 50% at 50% 48%, var(--k-glow), transparent 80%);
}

/* ── Canvas: drawn at --dw and zoomed to the card; the stepped zooms are for browsers without the trig ── */
.kit-in {
  --dw: 28rem;
  --zmax: 1.125;
  box-sizing: border-box;
  width: var(--dw);
  flex: none;
  padding: 2.5rem 2.5rem 2.75rem;
  display: flex;
  flex-direction: column;
  font-size: 1rem;
  line-height: 1.4;
  color: var(--foreground);
  zoom: .78;
}
@container (min-width: 400px) { .kit-in { zoom: .9; } }
@container (min-width: 460px) { .kit-in { zoom: 1; } }
@container (min-width: 520px) { .kit-in { zoom: 1.125; } }
.kit-in--wide { --dw: 50rem; padding-inline: 3rem; }
@container (max-width: 720px) { .kit-in--wide { --dw: 28rem; padding-inline: 2.5rem; } }
@supports (zoom: tan(atan2(1px, 2px))) {
  .kit-stage .kit-in { zoom: min(tan(atan2(100cqw, var(--dw))), var(--zmax)); }
}
.kit-in p { margin: 0; }
.kit-in :deep(*) { box-sizing: border-box; }

/* ── Motion: one short story per picture; only `from` keyframes, so the resting state is the still ── */
@keyframes k-rise { from { opacity: 0; translate: 0 .5rem; } }
@keyframes k-slide { from { opacity: 0; translate: 0 1.25rem; } }
@keyframes k-pop { from { opacity: 0; scale: .6; } }
@keyframes k-open { from { opacity: 0; translate: 0 -.5rem; scale: .96; } }
@keyframes k-fade { from { opacity: 0; } }
@keyframes k-hide { from { opacity: 1; } to { opacity: 0; } }
@keyframes k-wait { 0%, 70% { opacity: 1; } 100% { opacity: 0; } }
@keyframes k-grow { from { scale: 0 1; } }
@keyframes k-type { from { clip-path: inset(0 100% 0 0); } }
@keyframes k-drop { 0% { opacity: 0; translate: 0 -1.25rem; } 55% { opacity: 1; translate: 0 .2rem; } }
@keyframes k-up { from { translate: 0 var(--row); } }
@keyframes k-spot { 0% { opacity: 0; translate: -4rem 7rem; } 22% { opacity: 1; translate: -4rem 7rem; } }
@keyframes k-dot { from { scale: .375 1; opacity: 0; } }

.kit-stage[data-play] .m-ty { animation: k-type var(--d) steps(var(--n), end) var(--at) backwards; }

/* Commands: it types itself, the output lands line by line, "module ready", then the table */
.kit-stage[data-play] .kit-in--commands .m-lines > p:nth-child(2) { animation: k-rise 300ms var(--k-ease) 2500ms backwards; }
.kit-stage[data-play] .kit-in--commands .m-lines > p:nth-child(3) { animation: k-rise 300ms var(--k-ease) 2620ms backwards; }
.kit-stage[data-play] .kit-in--commands .m-lines > p:nth-child(4) { animation: k-rise 300ms var(--k-ease) 2740ms backwards; }
.kit-stage[data-play] .kit-in--commands .m-acc-line { animation: k-rise 400ms var(--k-ease) 3200ms backwards; }
.kit-stage[data-play] .kit-in--commands .m-lines > p:last-child { animation: k-fade 200ms var(--k-ease) 3500ms backwards; }
.kit-stage[data-play] .kit-in--commands .m-inv { animation: k-slide 500ms var(--k-ease) 3900ms backwards; }

/* Tenancy: the switcher opens and the check moves to Northwind */
.kit-stage[data-play] .m-switcher { animation: k-open 400ms var(--k-ease) 500ms backwards; }
.kit-stage[data-play] .m-switcher .m-opt { animation: k-rise 300ms var(--k-ease) backwards; }
.kit-stage[data-play] .m-switcher .m-opt:nth-child(2) { animation-delay: 900ms; }
.kit-stage[data-play] .m-switcher .m-opt:nth-child(3) { animation-delay: 1020ms; }
.kit-stage[data-play] .m-switcher .m-opt:nth-child(4) { animation-delay: 1140ms; }
.kit-stage[data-play] .m-switcher .m-opt:nth-child(3)::before { opacity: 0; animation: k-hide 300ms var(--k-ease) 2300ms backwards; }
.kit-stage[data-play] .m-switcher .m-opt.is-on::before { animation: k-fade 300ms var(--k-ease) 2300ms backwards; }
.kit-stage[data-play] .m-switcher .m-opt.is-on .m-ico { animation: k-up 450ms var(--k-ease) 2300ms backwards; }
.kit-stage[data-play] .kit-in--tenancy .m-ws { animation: k-rise 400ms var(--k-ease) 100ms backwards; }

/* Payments: the plan is chosen, the subscription appears and goes from pending to active */
.kit-stage[data-play] .m-subs { animation: k-slide 500ms var(--k-ease) 600ms backwards; }
.kit-stage[data-play] .m-plan:last-child { animation: k-rise 350ms var(--k-ease) 100ms backwards; }
.kit-stage[data-play] .m-subs .m-was { animation: k-wait 2300ms var(--k-ease) 600ms backwards; }
.kit-stage[data-play] .m-subs .m-now { animation: k-pop 350ms var(--k-ease) 2300ms backwards; }
.kit-stage[data-play] .m-subs .m-row-in > .t-b { animation: k-fade 400ms var(--k-ease) 2500ms backwards; }

/* Tours: scrim, the cut-out travels to "New client", the card, step 1 to 2 */
.kit-stage[data-play] .m-scrim { animation: k-fade 400ms var(--k-ease) 300ms backwards; }
.kit-stage[data-play] .m-cutout { animation: k-spot 1300ms var(--k-ease) 500ms backwards; }
.kit-stage[data-play] .m-tour { animation: k-rise 400ms var(--k-ease) 1900ms backwards; }
.kit-stage[data-play] .m-steps i.is-on { animation: k-dot 300ms var(--k-ease) 3000ms backwards; }
.kit-stage[data-play] .m-steps i.is-on::after { animation: k-fade 300ms var(--k-ease) 3000ms backwards; }
.kit-stage[data-play] .m-steps i:first-child::after { opacity: 0; animation: k-hide 300ms var(--k-ease) 3000ms backwards; }
.kit-stage[data-play] .m-tour .t-h, .kit-stage[data-play] .m-tour .m-soft-text { animation: k-fade 300ms var(--k-ease) 3000ms backwards; }

/* Domains: waiting for DNS, the records tick, then verified with its lock */
.kit-stage[data-play] .m-recs { animation: k-rise 400ms var(--k-ease) 200ms backwards; }
.kit-stage[data-play] .m-rec:nth-of-type(1) .m-ico { animation: k-pop 250ms var(--k-ease) 1000ms backwards; }
.kit-stage[data-play] .m-rec:nth-of-type(2) .m-ico { animation: k-pop 250ms var(--k-ease) 1400ms backwards; }
.kit-stage[data-play] .m-foot { animation: k-fade 400ms var(--k-ease) 1800ms backwards; }
.kit-stage[data-play] .m-chrome .m-wait { animation: k-wait 2400ms var(--k-ease) 300ms backwards; }
.kit-stage[data-play] .m-chrome .m-acc { animation: k-pop 350ms var(--k-ease) 2400ms backwards; }
.kit-stage[data-play] .m-lock { animation: k-pop 300ms var(--k-ease) 2600ms backwards; }

/* Agent: the request lands, then each tool of the kit is called and the checks pass */
.kit-stage[data-play] .m-prompt { animation: k-rise 400ms var(--k-ease) 200ms backwards; }
.kit-stage[data-play] .m-tool { animation: k-rise 350ms var(--k-ease) var(--d) backwards; }
.kit-stage[data-play] .m-tool .m-pop { animation: k-pop 350ms var(--k-ease) calc(var(--d) + 300ms) backwards; }

/* Admin: the workspaces list in, then the "signed in as" banner slides in */
.kit-stage[data-play] .kit-in--admin .m-main .m-trow:nth-child(n + 3) { animation: k-rise 300ms var(--k-ease) backwards; }
.kit-stage[data-play] .kit-in--admin .m-main .m-trow:nth-child(3) { animation-delay: 300ms; }
.kit-stage[data-play] .kit-in--admin .m-main .m-trow:nth-child(4) { animation-delay: 420ms; }
.kit-stage[data-play] .kit-in--admin .m-main .m-trow:nth-child(5) { animation-delay: 540ms; }
.kit-stage[data-play] .kit-in--admin .m-main .m-trow:nth-child(6) { animation-delay: 660ms; }
.kit-stage[data-play] .m-signed { animation: k-slide 500ms var(--k-ease) 2000ms backwards; }
.kit-stage[data-play] .m-signed > * { animation: k-fade 300ms var(--k-ease) 2300ms backwards; }

/* Roles: the grid, the team, and the one switch that turns on (scripted through mood-ui's own transition) */
.kit-stage[data-play] .m-perms .m-prow { animation: k-rise 300ms var(--k-ease) backwards; }
.kit-stage[data-play] .m-perms .m-prow:nth-child(2) { animation-delay: 200ms; }
.kit-stage[data-play] .m-perms .m-prow:nth-child(3) { animation-delay: 320ms; }
.kit-stage[data-play] .m-perms .m-prow:nth-child(4) { animation-delay: 440ms; }
.kit-stage[data-play] .m-perms .m-prow:nth-child(5) { animation-delay: 560ms; }
.kit-stage[data-play] .m-team { animation: k-slide 500ms var(--k-ease) 900ms backwards; }
.kit-stage[data-play] .m-acc-pill::after { animation: k-fade 350ms var(--k-ease) 1650ms backwards; }

/* Public page: the page builds up and a block is added */
.kit-stage[data-play] .m-hero > * { animation: k-rise 300ms var(--k-ease) backwards; }
.kit-stage[data-play] .m-hero > :nth-child(2) { animation-delay: 100ms; }
.kit-stage[data-play] .m-hero > :nth-child(3) { animation-delay: 200ms; }
.kit-stage[data-play] .m-hero > :nth-child(4) { animation-delay: 300ms; }
.kit-stage[data-play] .m-tiles i { animation: k-rise 300ms var(--k-ease) backwards; }
.kit-stage[data-play] .m-tiles i:nth-child(1) { animation-delay: 700ms; }
.kit-stage[data-play] .m-tiles i:nth-child(2) { animation-delay: 820ms; }
.kit-stage[data-play] .m-tiles i:nth-child(3) { animation: k-drop 500ms var(--k-ease) 1800ms backwards; }
.kit-stage[data-play] .m-picker { animation: k-slide 500ms var(--k-ease) 2500ms backwards; }

/* Branches: pins drop one by one, the open one last, then the list */
.kit-stage[data-play] .m-pin { animation: k-drop 500ms var(--k-ease) backwards; }
.kit-stage[data-play] .m-pin:nth-of-type(2) { animation-delay: 1500ms; }
.kit-stage[data-play] .m-pin:nth-of-type(3) { animation-delay: 700ms; }
.kit-stage[data-play] .m-pin:nth-of-type(4) { animation-delay: 1100ms; }
.kit-stage[data-play] .m-places { animation: k-slide 500ms var(--k-ease) 2300ms backwards; }

/* AI: the question, the answer types out, the bars fill, the action waits */
.kit-stage[data-play] .m-bubble { animation: k-rise 350ms var(--k-ease) 200ms backwards; }
.kit-stage[data-play] .m-says .m-ico { animation: k-pop 250ms var(--k-ease) 700ms backwards; }
.kit-stage[data-play] .m-bars i { transform-origin: left; animation: k-grow 450ms var(--k-ease) backwards; }
.kit-stage[data-play] .m-bars i:nth-of-type(1) { animation-delay: 2500ms; }
.kit-stage[data-play] .m-bars i:nth-of-type(2) { animation-delay: 2620ms; }
.kit-stage[data-play] .m-bars i:nth-of-type(3) { animation-delay: 2740ms; }
.kit-stage[data-play] .m-bars span, .kit-stage[data-play] .m-bars b { animation: k-fade 300ms var(--k-ease) 2500ms backwards; }
.kit-stage[data-play] .m-ask { animation: k-slide 500ms var(--k-ease) 3300ms backwards; }

/* Sign-in: the page, the passkey prompt, then the two-factor code types itself and is verified */
.kit-stage[data-play] .kit-in--signin .m-si { animation: k-rise 400ms var(--k-ease) 100ms backwards; }
.kit-stage[data-play] .m-si-prov > * { animation: k-rise 300ms var(--k-ease) backwards; }
.kit-stage[data-play] .m-si-prov > :nth-child(1) { animation-delay: 300ms; }
.kit-stage[data-play] .m-si-prov > :nth-child(2) { animation-delay: 400ms; }
.kit-stage[data-play] .m-si-prov > :nth-child(3) { animation-delay: 500ms; }
.kit-stage[data-play] .m-si-prov > :nth-child(4) { animation-delay: 600ms; }
.kit-stage[data-play] .m-si-field, .kit-stage[data-play] .m-si-body > :last-child { animation: k-rise 300ms var(--k-ease) 800ms backwards; }
.kit-stage[data-play] .m-pass { animation: k-slide 500ms var(--k-ease) 1300ms backwards; }
.kit-stage[data-play] .m-pass > .m-ico { animation: k-pop 300ms var(--k-ease) 2200ms backwards; }
.kit-stage[data-play] .m-twofa { animation: k-open 400ms var(--k-ease) 2800ms backwards; }
.kit-stage[data-play] .m-ok { animation: k-rise 400ms var(--k-ease) 4600ms backwards; }

@media (prefers-reduced-motion: reduce) {
  .kit-stage *, .kit-stage *::before, .kit-stage *::after { animation: none !important; }
}

/* ── Type scale ── */
.t-h { font-size: .9375rem; font-weight: 600; line-height: 1.3; letter-spacing: -.01em; }
.t-b { font-size: .8125rem; line-height: 1.4; }
.t-m { font-size: .6875rem; line-height: 1.35; color: var(--muted-foreground); }
.t-fig { font-size: 1.75rem; font-weight: 700; line-height: 1; letter-spacing: -.02em; }
.t-big { font-size: 1.375rem; font-weight: 700; line-height: 1.15; letter-spacing: -.02em; }
.m-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
.m-soft-text { color: var(--muted-foreground); }
.m-cut { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.m-two { display: flex; flex-direction: column; min-width: 0; }
.m-ico { width: 1rem; height: 1rem; flex: none; }
.m-end { margin-left: auto; }

/* ── Depth: the main surface and the floating accents ── */
.m-main {
  position: relative;
  z-index: 1;
  overflow: hidden;
  background: var(--card);
  color: var(--card-foreground);
  border: 1px solid var(--border);
  border-radius: var(--k-r);
  box-shadow: var(--shadow-sm);
}
.m-float {
  position: relative;
  z-index: 2;
  overflow: hidden;
  width: 15.5rem;
  max-width: calc(100% - var(--out));
  background: var(--popover);
  color: var(--popover-foreground);
  border: 1px solid var(--border);
  border-radius: var(--k-f);
  box-shadow: var(--shadow-lg);
}
.m-float--br { align-self: flex-end; margin-top: calc(-1 * var(--ov)); margin-right: calc(-1 * var(--out)); }
.m-float--tl { align-self: flex-start; margin-bottom: calc(-1 * var(--ov)); margin-left: calc(-1 * var(--out)); }

/* ── Accent: the one primary element and its halo ── */
.m-acc { box-shadow: var(--k-halo); }
.m-acc-surface { border-color: color-mix(in oklab, var(--primary) 55%, var(--border)); box-shadow: var(--k-halo), var(--shadow-lg); }
.m-acc-line {
  display: flex;
  align-items: flex-start;
  gap: .5rem;
  margin-inline: -.5rem !important;
  padding: .4rem .5rem;
  border-radius: var(--k-s);
  background: var(--primary-subtle);
  color: var(--primary);
  font-weight: 600;
  box-shadow: var(--k-halo);
}
.m-acc-line .m-ico { margin-top: .05rem; }
.m-acc-pill { position: relative; border-radius: 999px; }
.m-acc-pill::after { content: ""; position: absolute; inset: 0; border-radius: inherit; box-shadow: var(--k-halo); pointer-events: none; }

/* ── Shared pieces ── */
.m-pad { padding: .875rem; }
.m-head { display: flex; align-items: center; justify-content: space-between; gap: .5rem; padding: .75rem .875rem; border-bottom: 1px solid var(--border); }
.m-row { display: flex; align-items: center; gap: .625rem; padding: .625rem .875rem; border-bottom: 1px solid var(--border); }
.m-row:last-child { border-bottom: 0; }
.m-th { padding-block: .5rem; }
.m-chrome { position: relative; display: flex; align-items: center; gap: .375rem; padding: .5rem .75rem; border-bottom: 1px solid var(--border); background: color-mix(in oklab, var(--muted) 50%, transparent); }
.m-chrome > i { width: .5rem; height: .5rem; flex: none; border-radius: 50%; background: var(--border); }
.m-chrome > .m-mono { margin-left: .375rem; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.m-who { display: flex; align-items: center; gap: .75rem; }
.m-skel { display: flex; flex-direction: column; gap: .5rem; padding: 0 .875rem 1rem; }
.m-skel i, .m-ghost i { display: block; height: .5rem; width: var(--w); border-radius: var(--k-s); background: var(--muted); }
.m-ghost { padding-block: 1rem; }
.m-none { flex: none; }

/* Terminal lines */
.m-lines { display: flex; flex-direction: column; gap: .5rem; font-size: .75rem; line-height: 1.45; }
.m-lines p { overflow-wrap: anywhere; }
.m-cmd b { margin-right: .4rem; color: var(--muted-foreground); font-weight: 400; }
.m-cmd > span { display: block; padding-left: 1.5rem; }
.m-cmd > em { font-style: normal; }
.m-caret { display: inline-block; width: .45rem; height: .9rem; vertical-align: -.15rem; background: var(--muted-foreground); opacity: .6; }
.m-out { display: flex; align-items: flex-start; gap: .5rem; color: var(--muted-foreground); }
.m-out .m-ico { margin-top: .05rem; }
.m-out span { opacity: .7; margin-left: .25rem; }

/* Tenancy */
.m-ws { width: 17.5rem; }
.m-switcher { padding: .5rem; width: 15rem; }
.m-cap { padding: .125rem .375rem .375rem; }
.m-opt { position: relative; isolation: isolate; display: flex; align-items: center; gap: .625rem; padding: .375rem; border-radius: var(--k-s); }
.m-opt::before { content: ""; position: absolute; inset: 0; z-index: -1; border-radius: inherit; background: var(--muted); opacity: 0; }
.m-opt.is-on::before { opacity: 1; }
.m-opt .m-two { flex: 1; }
@container (min-width: 721px) {
  .kit-in--tenancy { align-items: center; }
  .kit-in--tenancy .m-main { width: 33rem; }
  .kit-in--tenancy .m-float--tl { align-self: auto; transform: translateX(calc(-16.5rem + 8.75rem - var(--out))); }
  .kit-in--tenancy .m-float--br { align-self: auto; transform: translateX(calc(16.5rem - 7.5rem + var(--out))); }
}

/* Billing */
.m-plans { display: grid; grid-template-columns: 1fr 1fr; }
.m-plan { display: flex; flex-direction: column; align-items: flex-start; gap: .25rem; padding: .875rem .875rem calc(var(--ov) + .75rem); }
.m-plan + .m-plan { border-left: 1px solid var(--border); }
.m-price { display: flex; align-items: baseline; gap: .25rem; margin: .5rem 0 .625rem !important; }
.m-plan :deep(button) { align-self: stretch; margin-bottom: .5rem; }
.m-feat { display: flex; align-items: center; gap: .375rem; color: var(--muted-foreground); }
.m-subs { display: flex; flex-direction: column; gap: .5rem; width: 19.5rem; }
.m-row-in { display: flex; align-items: center; gap: .625rem; }
.m-flip { position: relative; display: inline-flex; }
.m-was { position: absolute; inset: 0 auto 0 0; height: fit-content; margin-block: auto; opacity: 0; pointer-events: none; }

/* Commands */
.m-inv { width: 19.5rem; }
.m-inv-row { display: grid; grid-template-columns: 4.25rem minmax(0, 1fr) auto auto; gap: .5rem; }
.m-num { font-variant-numeric: tabular-nums; text-align: right; }

/* Tours */
.m-comp--tours { position: relative; }
.m-app-body { display: flex; }
.m-side { display: none; flex-direction: column; gap: .125rem; width: 11rem; flex: none; padding: .75rem .5rem; border-right: 1px solid var(--border); }
.m-side > span { padding: .375rem .5rem; border-radius: var(--k-s); color: var(--muted-foreground); }
.m-side > span.is-on { background: var(--muted); color: var(--foreground); font-weight: 500; }
.m-side-ws { display: flex; align-items: center; gap: .5rem; padding: .25rem .375rem .625rem; }
.m-page { flex: 1; min-width: 0; padding-bottom: .5rem; }
.m-page-head { display: flex; align-items: center; justify-content: space-between; gap: .75rem; padding: .875rem .875rem .75rem; }
.m-actions { display: flex; align-items: center; gap: .5rem; }
.m-only-wide { display: none !important; }
.m-client { display: grid; grid-template-columns: auto minmax(0, 7rem) minmax(0, 1fr); }
.m-client:first-of-type { border-top: 1px solid var(--border); }
.m-scrim { position: absolute; inset: 0; z-index: 2; background: var(--modo-scrim-solid, rgba(9, 9, 11, .45)); pointer-events: none; }
/* the cut-out: the target sits over the scrim inside its ring */
.m-cutout { position: relative; z-index: 3; display: inline-flex; padding: .25rem; margin: -.25rem; border-radius: var(--k-s); background: var(--card); outline: 2px solid var(--primary); outline-offset: 0; box-shadow: var(--k-halo); }
.m-tour { position: absolute; z-index: 4; top: 6.25rem; right: calc(-1 * var(--out)); width: 15.5rem; padding: .875rem; display: flex; flex-direction: column; gap: .375rem; }
.m-tour-top { display: flex; align-items: center; justify-content: space-between; }
.m-steps { display: inline-flex; gap: .25rem; }
.m-steps i { position: relative; width: .375rem; height: .375rem; border-radius: 999px; background: color-mix(in oklab, var(--muted-foreground) 40%, transparent); }
.m-steps i::after { content: ""; position: absolute; inset: 0; border-radius: inherit; background: var(--foreground); opacity: 0; transform-origin: left; }
.m-steps i.is-on { width: 1rem; }
.m-steps i.is-on::after { opacity: 1; }
.m-tour-foot { display: flex; justify-content: flex-end; gap: .375rem; margin-top: .375rem; }

@container (min-width: 721px) {
  .m-comp--tours .m-app { width: 44rem; margin-inline: auto; }
  .m-side { display: flex; }
  .m-only-wide { display: inline-flex !important; }
  .m-client { grid-template-columns: auto minmax(0, 10rem) minmax(0, 1fr); }
  .m-tour { right: calc(50% - 22rem - var(--out)); top: 6.5rem; }
}

/* Domains */
.m-lock { width: .875rem; height: .875rem; color: var(--muted-foreground); }
.m-url { margin-left: .125rem !important; }
.m-recs { width: 16rem; }
.m-tools { width: 16.5rem; }
.m-tool { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; }
.m-tool .m-ico { width: .875rem; height: .875rem; color: var(--muted-foreground); }
.m-rec { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; }
.m-rec .m-ico, .m-foot .m-ico { width: .875rem; height: .875rem; color: var(--muted-foreground); }
.m-wait { position: absolute; inset-block: 0; right: .75rem; height: fit-content; margin-block: auto; opacity: 0; pointer-events: none; }
.m-foot { display: flex; align-items: center; gap: .375rem; padding: .5rem .875rem .625rem; border-top: 1px solid var(--border); background: color-mix(in oklab, var(--muted) 50%, transparent); }

/* Admin */
.m-trow { display: grid; grid-template-columns: minmax(0, 1fr) 3.75rem 5.5rem; gap: .5rem; }
.m-trow > :last-child { white-space: nowrap; }
.m-trow > span:nth-child(2) { color: var(--muted-foreground); }
.m-trow > b { font-weight: 500; }
.m-signed { display: flex; align-items: center; gap: .625rem; width: 19.5rem; }
.m-signed > span { flex: 1; min-width: 0; }

/* Roles */
.m-team { width: 16rem; }
.m-person { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; padding-block: .5rem; }
.m-prow { display: grid; grid-template-columns: minmax(0, 1fr) repeat(3, 3.75rem); gap: .25rem; }
.m-prow > span:not(:first-child) { justify-self: center; }
.m-th.m-prow { border-top: 1px solid var(--border); }
.m-sw { display: inline-flex; line-height: 0; }
.m-sw :deep(.modo-switch-track) { margin-top: 0; }

/* Public page */
.m-hero { display: flex; flex-direction: column; align-items: flex-start; gap: .5rem; padding: 1.125rem 1rem 1rem; }
.m-hero :deep(button) { margin-top: .25rem; }
.m-tiles { display: grid; grid-template-columns: repeat(3, 1fr); gap: .5rem; padding: 0 1rem 1.25rem; }
.m-tiles i { height: 3rem; border-radius: var(--k-s); background: var(--muted); }
.m-picker { display: flex; flex-direction: column; gap: .625rem; width: 15rem; }
.m-pick { display: flex; align-items: center; gap: .5rem; }
.m-pick > span { width: 3.75rem; flex: none; }
.m-sat { width: 1.25rem; height: 1.25rem; border-radius: 50%; background: oklch(.78 .06 var(--h)); }
.m-sat.is-on { background: var(--primary); box-shadow: 0 0 0 2px var(--popover), 0 0 0 4px var(--foreground); }
.m-cor { width: 1.25rem; height: 1.25rem; border: 1.5px solid var(--muted-foreground); border-radius: min(var(--c), 50%); opacity: .5; }
.m-cor.is-on { border-color: var(--foreground); opacity: 1; }

/* Sign-in */
.m-si-head { display: flex; flex-direction: column; align-items: center; gap: .125rem; padding: 1rem .875rem .75rem; }
.m-si-head .t-h { margin-top: .375rem; }
.m-si-body { display: flex; flex-direction: column; gap: .5rem; padding: 0 .875rem calc(var(--ov) + .625rem); }
.m-si-prov { display: grid; grid-template-columns: 1fr 1fr; gap: .375rem; }
.m-or { display: flex; align-items: center; gap: .625rem; }
.m-or i { flex: 1; height: 1px; background: var(--border); }
.m-si-field { display: flex; align-items: center; height: 2.25rem; padding-inline: .75rem; border: 1px solid var(--border); border-radius: var(--k-s); background: var(--background); }
.kit-in--signin .m-float--tl { margin-bottom: -.4rem; }
.m-twofa { display: flex; flex-direction: column; gap: .625rem; width: 17rem; padding: .875rem; }
.m-twofa :deep(.modo-field-wrapper) { flex: 1 1 0; min-width: 0; }
.m-twofa :deep(.modo-field-wrapper > div), .m-twofa :deep([role="group"]) { gap: .375rem; }
.m-mark { width: 1rem; height: 1rem; flex: none; margin-right: .375rem; }
.m-twofa .m-acc-line { margin-inline: 0 !important; }
.m-pass { display: flex; align-items: center; gap: .75rem; width: 18rem; padding: .75rem .875rem; }
.m-pass .m-two { flex: 1; }
.m-tile { display: grid; place-items: center; width: 2.25rem; height: 2.25rem; flex: none; border-radius: var(--k-s); background: var(--muted); }
.m-tile .m-ico { width: 1.25rem; height: 1.25rem; }
@container (min-width: 721px) {
  .kit-in--signin { display: grid; grid-template-columns: 1fr 20rem 1fr; align-items: stretch; }
  .kit-in--signin .m-main { grid-column: 2; grid-row: 1 / span 2; width: auto; }
  .kit-in--signin .m-si-body { padding-bottom: 1rem; }
  .kit-in--signin .m-float { max-width: none; margin: 0; }
  .kit-in--signin .m-float--tl { grid-column: 1; grid-row: 1; justify-self: end; align-self: start; margin: 4.5rem -.75rem 0 0; width: 15rem; }
  .kit-in--signin .m-float--br { grid-column: 3; grid-row: 2; justify-self: start; align-self: end; margin: 0 0 3.5rem -.75rem; width: 15.5rem; }
}

/* Agent: on a wide card the window sits left and the tools called step out of it on the right */
@container (min-width: 721px) {
  .kit-in--agent { display: grid; grid-template-columns: 26rem 20rem; justify-content: center; align-items: center; column-gap: .75rem; }
  .kit-in--agent .m-main { width: auto; }
  .kit-in--agent .m-float { align-self: center; width: auto; margin: 5rem 0 0 0; }
}

/* Branches */
.m-map { height: 11rem; background: color-mix(in oklab, var(--muted) 60%, var(--card)); }
.m-roads { position: absolute; inset: 0; width: 100%; height: 100%; }
.m-roads path { fill: none; stroke: var(--card); stroke-width: 7; }
.m-pin { position: absolute; display: inline-flex; align-items: center; gap: .25rem; padding: .25rem .625rem .25rem .375rem; border: 1px solid var(--border); border-radius: var(--k-s); background: var(--card); font-size: .8125rem; font-weight: 500; white-space: nowrap; box-shadow: var(--shadow-sm); }
.m-pin .m-ico { color: var(--muted-foreground); }
.m-pin--on { background: var(--primary); border-color: var(--primary); color: var(--primary-foreground); box-shadow: var(--k-halo); }
.m-pin--on .m-ico { color: inherit; }
.m-places { width: 18rem; }
.m-place { justify-content: space-between; }

/* AI add-on */
.m-chat { display: flex; flex-direction: column; gap: .625rem; }
.m-bubble { align-self: flex-end; max-width: 85%; padding: .5rem .75rem; border-radius: var(--k-f); background: var(--muted); }
.m-says { display: flex; align-items: center; gap: .5rem; font-weight: 600; }
.m-says .m-ico { color: var(--foreground); }
.m-bars { display: grid; grid-template-columns: 5rem minmax(0, 1fr) 1.5rem; align-items: center; gap: .5rem .625rem; }
.m-bars i { display: block; height: .5rem; width: var(--p); border-radius: var(--k-s); background: color-mix(in oklab, var(--foreground) 22%, transparent); }
.m-bars i:first-of-type { background: var(--foreground); }
.m-bars b { color: var(--foreground); text-align: right; font-variant-numeric: tabular-nums; }
.m-input { display: block; height: 2.25rem; margin-top: .375rem; border: 1px solid var(--border); border-radius: var(--k-s); background: var(--background); }
.m-ask { display: flex; flex-direction: column; gap: .75rem; width: 16.5rem; }
.m-ask-foot { display: flex; justify-content: flex-end; gap: .375rem; }
</style>
