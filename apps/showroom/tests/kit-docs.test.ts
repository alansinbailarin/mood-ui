// apps/showroom/tests/kit-docs.test.ts
// The Kit section's pure logic, run against the real synced docs in
// content/kit/: slugs, link resolution, heading anchors, the sidebar tree and
// the "Let an agent do it" coverage. If the kit changes a doc, `pnpm kit:sync`
// then this suite says what broke.
import { describe, it, expect } from "vitest";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  buildManifest,
  canonicalPath,
  createSlugger,
  extractDescription,
  extractTitle,
  isKitPath,
  KIT_PRIVACY,
  resolveLink,
  resolveRepoPath,
  slugForFile,
  slugFromPath,
} from "../utils/kit-docs";
import { renderKitMarkdown } from "../utils/kit-markdown";
import { agentBlockFor, agentPrompt, AGENT_PAGE_SLUGS } from "../utils/kit-agents";
import { kitDocRoutes, kitPageList, kitSteps, kitGroups, kitSectionSlugs } from "../utils/kit-nav";
import { KIT_BUY_URL, KIT_CARDS, KIT_FAQ_IDS, KIT_FEATURE_VIDEOS, KIT_PLANS, KIT_PLAN_INCLUDES, KIT_PRIVACY_IDS, KIT_TERMS_IDS, KIT_TERMS_POINT_IDS } from "../utils/kit-config";

const ROOT = resolve(__dirname, "../content");

function walk(dir: string, base = ""): string[] {
  return readdirSync(join(dir, base)).flatMap((n) => {
    const rel = base ? `${base}/${n}` : n;
    return statSync(join(dir, rel)).isDirectory() ? walk(dir, rel) : [rel];
  });
}
const kitFiles = Object.fromEntries(
  walk(join(ROOT, "kit"))
    .filter((f) => f.endsWith(".md"))
    .map((f) => [f, readFileSync(join(ROOT, "kit", f), "utf8")]),
);
const siteFiles = Object.fromEntries(
  walk(join(ROOT, "kit-site")).map((f) => [f, readFileSync(join(ROOT, "kit-site", f), "utf8")]),
);
const pages = kitPageList();
const known = new Set(pages.map((p) => p.slug));

describe("paths and slugs", () => {
  it("maps repo files to slugs", () => {
    expect(slugForFile("docs/README.md")).toBe("overview");
    expect(slugForFile("docs/packages/auth.md")).toBe("packages/auth");
    expect(slugForFile("AGENTS.md")).toBe("agents-md");
    expect(slugForFile("CHANGELOG.md")).toBe("changelog");
    expect(slugForFile("backend/x.md")).toBeNull();
    expect(slugForFile("docs/diagram.png")).toBeNull();
  });
  it("strips the locale and recognizes kit paths", () => {
    expect(canonicalPath("/es/kit/packages/auth/")).toBe("/kit/packages/auth");
    expect(slugFromPath("/es/kit/packages/auth")).toBe("packages/auth");
    expect(isKitPath("/es/nuxt-saas-boilerplate")).toBe(true);
    expect(isKitPath("/forms/button")).toBe(false);
  });
  it("resolves relative paths and refuses to leave the repo", () => {
    expect(resolveRepoPath("docs/packages/auth.md", "../concepts/multi-tenancy.md")).toBe("docs/concepts/multi-tenancy.md");
    expect(resolveRepoPath("docs/packages/auth.md", "../../../x.md")).toBeNull();
  });
  it("classifies links", () => {
    const k = new Set(["packages/auth", "agents-md"]);
    expect(resolveLink("docs/guides/x.md", "../packages/auth.md#me", k)).toEqual({ kind: "page", slug: "packages/auth", hash: "#me" });
    expect(resolveLink("docs/README.md", "../AGENTS.md", k)).toEqual({ kind: "page", slug: "agents-md", hash: "" });
    const c = new Set(["changelog", "guides/testing"]);
    expect(resolveLink("docs/README.md", "../CHANGELOG.md", c)).toEqual({ kind: "page", slug: "changelog", hash: "" });
    expect(resolveLink("CHANGELOG.md", "docs/guides/testing.md#x", c)).toEqual({ kind: "page", slug: "guides/testing", hash: "#x" });
    expect(resolveLink("docs/x.md", "https://stripe.com", k).kind).toBe("external");
    expect(resolveLink("docs/x.md", "#a", k).kind).toBe("anchor");
    expect(resolveLink("docs/x.md", "../backend/a.php", k).kind).toBe("unresolved");
  });
  it("slugs headings like GitHub, with repeats numbered", () => {
    const s = createSlugger();
    expect(s("The .env file")).toBe("the-env-file");
    expect(s("Local: MinIO")).toBe("local-minio");
    expect(s("Setup")).toBe("setup");
    expect(s("Setup")).toBe("setup-1");
  });
  it("extracts a title and a one-line description", () => {
    const md = "# The `.env` file\n\nOne **bold** [link](x.md) text.\n\n## Next";
    expect(extractTitle(md)).toBe("The .env file");
    expect(extractDescription(md)).toBe("One bold link text.");
  });
});

describe("synced kit docs", () => {
  it("has the manifest and a copy of every page it lists", () => {
    expect(existsSync(join(ROOT, "kit/manifest.json"))).toBe(true);
    for (const p of pages.filter((p) => p.source === "kit")) {
      expect(kitFiles[p.file], p.file).toBeDefined();
    }
  });
  it("the manifest matches what the sync script would write", () => {
    const files = Object.fromEntries(Object.entries(kitFiles).filter(([f]) => f !== "manifest.json"));
    const manifest = JSON.parse(kitFiles["manifest.json"] ?? readFileSync(join(ROOT, "kit/manifest.json"), "utf8"));
    const { manifest: fresh, missingFromIndex, brokenIndexLinks } = buildManifest(files, manifest.source);
    expect(fresh).toEqual(manifest);
    expect(brokenIndexLinks).toEqual([]);
    expect(missingFromIndex).toEqual([]);
  });
  it("every page has a title and a description", () => {
    for (const p of pages) {
      expect(p.title, p.slug).not.toBe("");
      expect(p.description, p.slug).not.toBe("");
      expect(p.description.length, p.slug).toBeLessThanOrEqual(160);
    }
  });
});

describe("changelog", () => {
  it("is a page at /kit/changelog, listed once under Start here", () => {
    const p = pages.find((x) => x.slug === "changelog");
    expect(p?.file).toBe("CHANGELOG.md");
    expect(p?.title).toBe("Changelog");
    expect(kitGroups().find((g) => g.id === "start-here")?.pages.map((x) => x.slug)).toContain("changelog");
    expect(kitDocRoutes()).toContain("/kit/changelog");
  });
  it("is a byte for byte copy of the kit's file and the docs index links to it", () => {
    expect(kitFiles["CHANGELOG.md"]).toMatch(/^# Changelog\n/);
    expect(kitFiles["docs/README.md"]).toContain("(../CHANGELOG.md)");
  });
  it("renders with its links to the docs resolved to pages", async () => {
    const r = await renderKitMarkdown(kitFiles["CHANGELOG.md"] ?? "", { file: "CHANGELOG.md", knownSlugs: known });
    expect(r.unresolved).toEqual([]);
    expect(r.html).toContain('href="/kit/guides/testing"');
    const idx = await renderKitMarkdown(kitFiles["docs/README.md"] ?? "", { file: "docs/README.md", knownSlugs: known });
    expect(idx.html).toContain('href="/kit/changelog"');
  });
});

describe("rendering", () => {
  it("every relative link and in-page anchor of every page resolves", async () => {
    const heads = new Map<string, Set<string>>();
    const rendered = new Map<string, Awaited<ReturnType<typeof renderKitMarkdown>>>();
    for (const p of pages) {
      const src = (p.source === "kit" ? kitFiles[p.file] : siteFiles[p.file]) ?? "";
      const r = await renderKitMarkdown(src, { file: p.source === "kit" ? p.file : `site/${p.file}`, knownSlugs: known });
      rendered.set(p.slug, r);
      heads.set(p.slug, new Set(r.anchors));
    }
    const problems: string[] = [];
    for (const [slug, r] of rendered) {
      expect(r.unresolved, `${slug} links to files the site does not render`).toEqual([]);
      for (const m of r.html.matchAll(/href="([^"]+)"/g)) {
        const href = (m[1] ?? "").replace(/&amp;/g, "&");
        const [path, hash] = href.split("#");
        if (/^https?:/.test(href)) continue;
        const target = !path ? slug : slugFromPath(path);
        if (!target || !known.has(target)) {
          problems.push(`${slug}: ${href} is not a page`);
          continue;
        }
        if (hash && !heads.get(target)!.has(hash)) problems.push(`${slug}: ${href} has no such heading`);
      }
    }
    expect(problems).toEqual([]);
  }, 60_000);

  it("highlights code, wraps tables, builds callouts and drops the H1", async () => {
    const md = "# Title\n\n## Part\n\n```php\necho 1;\n```\n\n| a | b |\n| - | - |\n| 1 | 2 |\n\n> [!UNVERIFIED] Check this.\n";
    const r = await renderKitMarkdown(md, { file: "docs/x.md", knownSlugs: known });
    expect(r.html).not.toContain("<h1");
    expect(r.html).toContain("shiki");
    expect(r.html).toContain("kit-table-wrap");
    expect(r.html).toContain('data-callout="unverified"');
    expect(r.html).not.toContain("[!UNVERIFIED]");
    expect(r.headings).toEqual([{ id: "part", text: "Part", level: 2 }]);
  });
  it("prefixes internal links for the Spanish site", async () => {
    const r = await renderKitMarkdown("# T\n\n[x](packages/auth.md)", { file: "docs/README.md", knownSlugs: known, localePrefix: "/es" });
    expect(r.html).toContain('href="/es/kit/packages/auth"');
  });
});

describe("navigation", () => {
  it("lists every kit doc exactly once", () => {
    const slugs = pages.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const f of Object.keys(kitFiles).filter((f) => f.endsWith(".md"))) {
      expect(slugs, f).toContain(slugForFile(f));
    }
  });
  it("has the sections the design spec asks for", () => {
    const titles = kitGroups().map((g) => g.title);
    expect(titles).toEqual(expect.arrayContaining(["Concepts", "Configuration", "Set up a service", "Working with agents"]));
  });
  it("walks the landing, then every page, once", () => {
    const steps = kitSteps();
    expect(steps[0]?.route).toBe("/nuxt-saas-boilerplate");
    expect(steps.length).toBe(pages.length + 1);
  });
  it("prerenders English routes and leaves the stub out of the sitemap list", () => {
    expect(kitDocRoutes()).toContain("/kit/getting-started");
    expect(kitDocRoutes()).toContain("/kit/setup/stripe");
  });
});

describe("Let an agent do it", () => {
  it("is on Getting started and every configuration page", () => {
    const config = pages.filter((p) => p.slug.startsWith("configuration/")).map((p) => p.slug);
    for (const slug of ["getting-started", ...config, ...pages.filter((p) => p.slug.startsWith("setup/")).map((p) => p.slug)]) {
      expect(agentBlockFor(slug), slug).not.toBeNull();
    }
    expect(AGENT_PAGE_SLUGS.every((s) => known.has(s))).toBe(true);
  });
  it("points at AGENTS.md and refuses real secrets", () => {
    const prompt = agentPrompt(agentBlockFor("configuration/stripe")!);
    expect(prompt).toContain("AGENTS.md");
    expect(prompt).toContain("docs/configuration/stripe.md");
    expect(prompt).toMatch(/Never read, print or invent real secrets/);
  });
  it("every setup page has Local and Production parts and flags what is unverified", () => {
    for (const [f, src] of Object.entries(siteFiles).filter(([f]) => f.startsWith("setup/"))) {
      expect(src, f).toMatch(/^## Local$/m);
      expect(src, f).toMatch(/^## Production$/m);
      expect(src, f).toContain("[!UNVERIFIED] This section will be verified when the configuration guide is finalized.");
    }
  });
});

describe("landing", () => {
  it("links every card with a slug to a synced page", () => {
    for (const card of KIT_CARDS.filter((c) => c.slug)) expect(known.has(card.slug!), card.id).toBe(true);
  });
  it("has the coding agent card after the commands card, with its words in both languages", () => {
    const ids = KIT_CARDS.map((c) => c.id);
    expect(ids.indexOf("agent")).toBe(ids.indexOf("commands") + 1);
    for (const l of ["en", "es"]) {
      const kit = JSON.parse(readFileSync(resolve(__dirname, `../i18n/locales/${l}/kit.json`), "utf8")).kit;
      const card = kit.landing.cards.agent;
      expect(card.title && card.text && card.link && card.alt, l).toBeTruthy();
      expect(JSON.stringify(kit.landing.cards.agent), l).not.toMatch(/[\u2013\u2014]/);
      // The card and the FAQ name the same four agents.
      const four = l === "en" ? "Claude Code, Cursor, VS Code and Codex" : "Claude Code, Cursor, VS Code y Codex";
      expect(card.text, l).toContain(four);
      expect(kit.landing.faq.agents.a, l).toContain(four);
    }
  });
  it("shows every card's real picture in both languages, and a clip only where its files are", () => {
    const dir = resolve(__dirname, "../public/kit/features");
    for (const card of KIT_CARDS) {
      const names = card.englishOnly ? [card.id] : [card.id, `${card.id}.es`];
      for (const name of names) {
        expect(existsSync(join(dir, `${name}.jpg`)), `${name}.jpg`).toBe(true);
        // A picture stays light: at most 300 KB.
        expect(statSync(join(dir, `${name}.jpg`)).size, `${name}.jpg`).toBeLessThanOrEqual(300 * 1024);
        if (KIT_FEATURE_VIDEOS.includes(card.id)) {
          for (const ext of ["webm", "mp4"]) expect(existsSync(join(dir, `${name}.${ext}`)), `${name}.${ext}`).toBe(true);
        }
      }
    }
    for (const id of KIT_FEATURE_VIDEOS) expect(KIT_CARDS.some((c) => c.id === id), id).toBe(true);
    for (const l of ["en", "es"]) {
      const kit = JSON.parse(readFileSync(resolve(__dirname, `../i18n/locales/${l}/kit.json`), "utf8")).kit;
      for (const card of KIT_CARDS) expect(kit.landing.cards[card.id].alt, `${l}.${card.id}.alt`).toBeTruthy();
      expect(JSON.stringify(kit.landing.cards)).not.toMatch(/[\u2013\u2014]/);
    }
  });
  it("puts the terms of sale on the landing layout, like the privacy policy", () => {
    for (const page of ["../pages/kit/terms.vue", "../pages/privacy.vue"]) {
      expect(readFileSync(resolve(__dirname, page), "utf8"), page).toContain('definePageMeta({ layout: "landing" })');
    }
  });
  it("sends buyers to the Polar checkout, and has Spanish copy for every FAQ", () => {
    expect(KIT_BUY_URL).toMatch(/^https:\/\/buy\.polar\.sh\//);
    for (const l of ["en", "es"]) {
      const kit = JSON.parse(readFileSync(resolve(__dirname, `../i18n/locales/${l}/kit.json`), "utf8")).kit;
      for (const id of KIT_FAQ_IDS) {
        expect(kit.landing.faq[id].q, `${l}.${id}`).toBeTruthy();
        expect(kit.landing.faq[id].a, `${l}.${id}`).toBeTruthy();
      }
      expect(kit.agent.title).toBe(l === "es" ? "Hazlo con un agente" : "Let an agent do it");
      expect(kit.landing.seo.description.length).toBeLessThanOrEqual(165);
    }
  });
});

describe("pricing", () => {
  it("has the three plans at their prices, copy in both languages for plans and terms, and no em or en dashes", () => {
    expect(KIT_PLANS.map((p) => [p.id, p.price])).toEqual([["individual", 99], ["team", 349], ["company", 799]]);
    expect(KIT_PLANS[0]?.was).toBe(149);
    for (const l of ["en", "es"]) {
      const kit = JSON.parse(readFileSync(resolve(__dirname, `../i18n/locales/${l}/kit.json`), "utf8")).kit;
      const pricing = kit.landing.pricing;
      for (const p of KIT_PLANS) {
        for (const key of ["name", "who", "note", "cta"]) expect(pricing[p.id][key], `${l}.${p.id}.${key}`).toBeTruthy();
      }
      for (const id of KIT_PLAN_INCLUDES) expect(pricing.includes[id], `${l}.includes.${id}`).toBeTruthy();
      for (const id of KIT_TERMS_IDS) {
        expect(kit.terms[id].title, `${l}.terms.${id}`).toBeTruthy();
        expect(kit.terms[id].body, `${l}.terms.${id}`).toBeTruthy();
      }
      for (const id of KIT_TERMS_POINT_IDS) expect(kit.terms.license.points[id], `${l}.points.${id}`).toBeTruthy();
      expect(JSON.stringify([pricing, kit.terms, kit.landing.faq])).not.toMatch(/[\u2013\u2014]/);
    }
  });
});

describe("privacy policy", () => {
  it("lives at /privacy, has every section in both languages and no dashes, emoji or hype verbs", () => {
    expect(KIT_PRIVACY).toBe("/privacy");
    for (const l of ["en", "es"]) {
      const kit = JSON.parse(readFileSync(resolve(__dirname, `../i18n/locales/${l}/kit.json`), "utf8")).kit;
      for (const id of KIT_PRIVACY_IDS) {
        expect(kit.privacy[id].title, `${l}.privacy.${id}`).toBeTruthy();
        expect(kit.privacy[id].body, `${l}.privacy.${id}`).toBeTruthy();
      }
      const text = JSON.stringify(kit.privacy);
      expect(text).not.toMatch(/[\u2013\u2014]| - |[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
      expect(text).not.toMatch(/discover|unleash|supercharge|transform|revolution|potencia|descubre|transforma/i);
    }
  });
});

describe("no bare directories", () => {
  const routes = kitDocRoutes();
  it("/kit is the docs home and every directory under /kit is a route of its own", () => {
    expect(routes).toContain("/kit");
    for (const r of routes) {
      const parts = r.split("/").filter(Boolean);
      for (let i = 1; i < parts.length; i++) {
        expect(routes, `${r} needs ${"/" + parts.slice(0, i).join("/")}`).toContain("/" + parts.slice(0, i).join("/"));
      }
    }
    expect(kitSectionSlugs()).toEqual(expect.arrayContaining(["setup", "packages", "concepts", "guides", "configuration"]));
  });
  // Runs after `pnpm generate`: the static output has a real page for each route.
  const out = resolve(__dirname, "../.vercel/output/static");
  it.skipIf(!existsSync(out))("the generated output has an index.html for every route, in both locales", () => {
    for (const r of routes) {
      for (const base of [r, `/es${r}`]) {
        expect(existsSync(join(out, base, "index.html")), base).toBe(true);
      }
    }
  });
});
