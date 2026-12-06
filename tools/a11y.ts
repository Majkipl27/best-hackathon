/**
 * Accessibility check (PROJECT.md §12.5) on every screen of the app, in every theme:
 *  - axe, WCAG 2.2 A/AA (`wcag2a/2aa/21a/21aa/22aa`),
 *  - AAA contrast (axe `color-contrast-enhanced`, 7:1) in Prosty and in the contrast theme,
 *  - tap targets: every interactive element ≥ var(--tap) in both dimensions (44 px, 56 px in
 *    Prosty); inline links inside running text are exempt (WCAG 2.5.8 exception),
 *  - a visible focus indicator (outline or box-shadow) on every keyboard-focusable element.
 *
 *   pnpm build && pnpm start          # or pnpm dev; on seeded data (pnpm db:reset-demo once)
 *   pnpm test:a11y                    # A11Y_URL=http://localhost:3103 for another port
 *
 * Signs in with the demo code as Zbigniew (senior, 600 000 003), Kuba (volunteer, 600 000 002)
 * and Beata (organization admin, 600 000 028); onboarding screens use a throw-away number.
 * Reads only, except that throw-away profile. Env: A11Y_URL, A11Y_ONLY (substring filter on the
 * screen path), A11Y_VARIANTS (comma list of variant names).
 * Browser: Playwright's Chromium if installed (`pnpm exec playwright install chromium`),
 * otherwise the installed Google Chrome or Microsoft Edge.
 * Writes test-results/a11y.json; exits 1 when anything is found.
 */
import { mkdir, writeFile } from "node:fs/promises";

import AxeBuilder from "@axe-core/playwright";
import { chromium, type Browser, type BrowserContext, type Page } from "playwright";

const BASE = (process.env.A11Y_URL ?? "http://localhost:3000").replace(/\/$/, "");
const SENIOR = process.env.A11Y_SENIOR ?? "600 000 003"; // Zbigniew: own announcements + helps
const VOLUNTEER = process.env.A11Y_VOLUNTEER ?? "600 000 002"; // Kuba
const ORG_ADMIN = process.env.A11Y_ORG ?? "600 000 028"; // Beata
const ONLY = process.env.A11Y_ONLY;
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const ALL_VARIANTS = [
  { name: "standard·light", prefs: "standard.light.1", aaa: false },
  { name: "standard·dark", prefs: "standard.dark.1", aaa: false },
  { name: "standard·contrast", prefs: "standard.contrast.1", aaa: true },
  { name: "prosty·light·A++", prefs: "prosty.light.3", aaa: true },
  { name: "prosty·dark", prefs: "prosty.dark.1", aaa: true },
  { name: "prosty·contrast·A++", prefs: "prosty.contrast.3", aaa: true },
] as const;
type Variant = (typeof ALL_VARIANTS)[number];
const VARIANTS = process.env.A11Y_VARIANTS
  ? ALL_VARIANTS.filter((v) => process.env.A11Y_VARIANTS!.split(",").includes(v.name))
  : ALL_VARIANTS;

type Role = "signed-out" | "onboarding" | "senior" | "volunteer" | "org";
type Screen = { screen: string; path: string | null; setup?: string };
type Finding = {
  role: Role;
  screen: string;
  path: string;
  variant: string;
  rule: string;
  impact: string | null;
  help: string;
  nodes: number;
  targets: string[];
};

async function launch(): Promise<Browser> {
  try {
    return await chromium.launch();
  } catch {
    for (const channel of ["chrome", "msedge"]) {
      try {
        return await chromium.launch({ channel });
      } catch {}
    }
    throw new Error(
      "No browser: run `pnpm exec playwright install chromium` or install Google Chrome.",
    );
  }
}

async function newContext(browser: Browser) {
  return browser.newContext({
    baseURL: BASE,
    locale: "pl-PL",
    viewport: { width: 390, height: 844 },
  });
}

async function signIn(browser: Browser, phone: string): Promise<BrowserContext> {
  const ctx = await newContext(browser);
  const res = await ctx.request.post("/api/auth/phone/verify", {
    data: { phone, code: "000000" },
  });
  if (!res.ok())
    throw new Error(`Sign-in for ${phone} failed: ${res.status()} ${await res.text()}`);
  return ctx;
}

async function api<T>(ctx: BrowserContext, path: string): Promise<T> {
  const res = await ctx.request.get(path);
  const json = (await res.json()) as { data?: T; error?: { message: string } };
  if (!res.ok() || json.data === undefined) throw new Error(`${path}: ${json.error?.message}`);
  return json.data;
}

type Item = { id: string; status?: string };

/** Real ids from the seeded data, so dynamic screens have something to show. */
async function screensFor(role: Role, ctx: BrowserContext): Promise<Screen[]> {
  if (role === "signed-out") {
    return [
      { screen: "/start", path: "/start" },
      { screen: "/start/telefon", path: "/start/telefon" },
      { screen: "/logowanie", path: "/logowanie" },
      { screen: "/pomoc (signed out)", path: "/pomoc" },
      { screen: "/design-system", path: "/design-system" },
      // Offline fallback (plain HTML from app/offline/route.ts, shown by the service worker).
      { screen: "/offline", path: "/offline" },
    ];
  }
  if (role === "onboarding") {
    return [
      { screen: "/start/wiek", path: "/start/wiek" },
      { screen: "/start/o-tobie", path: "/start/o-tobie" },
    ];
  }
  if (role === "org") {
    const orgs = await api<{ orgId: string }[]>(ctx, "/api/org/mine");
    const events = orgs[0]
      ? await api<Item[]>(ctx, `/api/org/${orgs[0].orgId}/events`).catch(() => [])
      : [];
    return [
      { screen: "/organizacja", path: "/organizacja" },
      { screen: "/organizacja/wydarzenia/nowe", path: "/organizacja/wydarzenia/nowe" },
      {
        screen: "/organizacja/wydarzenia/[id]",
        path: events[0] ? `/organizacja/wydarzenia/${events[0].id}` : null,
      },
      { screen: "/organizacja/propozycje", path: "/organizacja/propozycje" },
      { screen: "/organizacja/kontakty", path: "/organizacja/kontakty" },
      { screen: "/organizacja/zgloszenia", path: "/organizacja/zgloszenia" },
    ];
  }

  const connections = await api<Item[]>(ctx, "/api/connections");
  const events = await api<Item[]>(ctx, "/api/events");
  const anns =
    role === "senior"
      ? await api<Item[]>(ctx, "/api/announcements/mine")
      : await api<Item[]>(ctx, "/api/announcements/nearby");
  const live = connections.find((c) => c.status === "accepted") ?? connections[0];
  const done = connections.find((c) => c.status === "done") ?? live;

  const shared: Screen[] = [
    { screen: "/", path: "/" },
    { screen: "/ogloszenia", path: "/ogloszenia" },
    { screen: "/ogloszenia/[id]", path: anns[0] ? `/ogloszenia/${anns[0].id}` : null },
    { screen: "/rozmowy", path: "/rozmowy" },
    { screen: "/rozmowy/[id]", path: live ? `/rozmowy/${live.id}` : null },
    { screen: "/wydarzenia/[id]", path: events[0] ? `/wydarzenia/${events[0].id}` : null },
    { screen: "/potwierdz/[id]", path: done ? `/potwierdz/${done.id}` : null },
    { screen: "/profil", path: "/profil" },
  ];
  if (role === "volunteer") {
    return [
      ...shared,
      { screen: "/historia", path: "/historia" },
      { screen: "/profil/pomagam", path: "/profil/pomagam" },
      { screen: "/zestawienie", path: "/zestawienie" },
    ];
  }
  return [
    { screen: "/rozmowa", path: "/rozmowa" },
    {
      screen: "/rozmowa/wsparcie",
      path: "/rozmowa/wsparcie",
      // The support screen reads its topic from sessionStorage (components/interview/hooks.ts).
      setup: JSON.stringify({ topic: "samotnosc", immediateDanger: false }),
    },
    { screen: "/ogloszenia/nowe", path: "/ogloszenia/nowe" },
    ...shared,
    { screen: "/wydarzenia", path: "/wydarzenia" },
    { screen: "/wydarzenia/kalendarz", path: "/wydarzenia/kalendarz" },
    { screen: "/wydarzenia/zaproponuj", path: "/wydarzenia/zaproponuj" },
    { screen: "/pomoc", path: "/pomoc" },
    { screen: "/profil/wyglad", path: "/profil/wyglad" },
  ];
}

/** Interactive elements smaller than var(--tap), except inline links inside running text. */
async function smallTargets(page: Page) {
  return page.evaluate(() => {
    const tap = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--tap"));
    const min = Number.isFinite(tap) ? tap : 44;
    const sel =
      "a[href], button, input:not([type=hidden]):not([type=checkbox]):not([type=radio]), select, textarea, summary, [role=button], [role=link], [role=switch], [role=tab]";
    const out: { selector: string; w: number; h: number }[] = [];
    for (const el of Array.from(document.querySelectorAll<HTMLElement>(sel))) {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (r.width <= 1 || r.height <= 1 || cs.visibility === "hidden" || cs.display === "none") {
        continue;
      }
      if (el.closest("[aria-hidden=true], [inert], .sr-only")) continue;
      // Skip link is off-screen until focused.
      if (el.classList.contains("skip-link") || r.bottom < 0 || r.right < 0) continue;
      // WCAG 2.5.8 exception: a link inside a sentence.
      if (el.tagName === "A" && cs.display === "inline") {
        const block = el.parentElement;
        const own = (el.textContent ?? "").trim().length;
        if (block && (block.textContent ?? "").trim().length > own) continue;
      }
      // Tolerance for subpixel rounding.
      if (r.width + 0.5 < min || r.height + 0.5 < min) {
        const label = (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 30);
        const id = el.id ? `#${el.id}` : "";
        out.push({
          selector: `${el.tagName.toLowerCase()}${id} "${label}"`,
          w: Math.round(r.width),
          h: Math.round(r.height),
        });
      }
    }
    return { min, out };
  });
}

/** Keyboard-focusable elements without a visible outline or box-shadow when focused. */
async function missingFocusRing(page: Page) {
  await page.keyboard.press("Tab"); // switch the page to keyboard modality (:focus-visible)
  return page.evaluate(() => {
    const sel =
      'a[href], button:not([disabled]), input:not([type=hidden]):not([disabled]), select, textarea, summary, [tabindex="0"]';
    const out: string[] = [];
    for (const el of Array.from(document.querySelectorAll<HTMLElement>(sel)).slice(0, 60)) {
      const r = el.getBoundingClientRect();
      if (r.width <= 1 || r.height <= 1 || el.closest("[aria-hidden=true], [inert]")) continue;
      el.focus({ preventScroll: true });
      if (document.activeElement !== el) continue;
      const cs = getComputedStyle(el);
      const outline = cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) >= 2;
      const shadow = cs.boxShadow !== "none";
      // Visually hidden radio/checkbox inputs show focus on their label / custom control.
      const proxy =
        (el instanceof HTMLInputElement && (el.type === "radio" || el.type === "checkbox")) ||
        r.width < 4;
      if (!outline && !shadow && !proxy) {
        const label = (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 30);
        out.push(`${el.tagName.toLowerCase()} "${label}"`);
      }
    }
    (document.activeElement as HTMLElement | null)?.blur();
    return out;
  });
}

async function checkPage(page: Page, variant: Variant) {
  const found: Omit<Finding, "role" | "screen" | "path" | "variant">[] = [];
  const axe = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  for (const v of axe.violations) {
    found.push({
      rule: v.id,
      impact: v.impact ?? null,
      help: v.help,
      nodes: v.nodes.length,
      targets: v.nodes.slice(0, 3).map((n) => n.target.join(" ")),
    });
  }
  if (variant.aaa) {
    const aaa = await new AxeBuilder({ page }).withRules(["color-contrast-enhanced"]).analyze();
    for (const v of aaa.violations) {
      found.push({
        rule: v.id,
        impact: v.impact ?? null,
        help: `${v.help} (AAA 7:1 required in Prosty and contrast)`,
        nodes: v.nodes.length,
        targets: v.nodes
          .slice(0, 3)
          .map((n) => `${n.target.join(" ")} ${n.any[0]?.message ?? ""}`.trim()),
      });
    }
  }
  const small = await smallTargets(page);
  if (small.out.length) {
    found.push({
      rule: "target-size-tap",
      impact: "serious",
      help: `Interactive element smaller than var(--tap) = ${small.min}px`,
      nodes: small.out.length,
      targets: small.out.slice(0, 3).map((t) => `${t.selector} ${t.w}×${t.h}`),
    });
  }
  const noRing = await missingFocusRing(page);
  if (noRing.length) {
    found.push({
      rule: "focus-visible-missing",
      impact: "serious",
      help: "No visible focus indicator (outline ≥ 2px or box-shadow) on keyboard focus",
      nodes: noRing.length,
      targets: noRing.slice(0, 3),
    });
  }
  return found;
}

async function main() {
  const browser = await launch();
  const findings: Finding[] = [];
  const notes: string[] = [];
  let pages = 0;

  const throwaway = `+4869${String(Math.floor(Math.random() * 1e7)).padStart(7, "0")}`;
  const roles: [Role, string | null][] = [
    ["signed-out", null],
    ["onboarding", throwaway],
    ["senior", SENIOR],
    ["volunteer", VOLUNTEER],
    ["org", ORG_ADMIN],
  ];

  for (const [role, phone] of roles) {
    const ctx = phone ? await signIn(browser, phone) : await newContext(browser);
    const screens = (await screensFor(role, ctx)).filter((s) => !ONLY || s.screen.includes(ONLY));
    for (const variant of VARIANTS) {
      await ctx.addCookies([{ name: "pz_prefs", value: variant.prefs, url: BASE }]);
      for (const s of screens) {
        if (!s.path) {
          if (variant === VARIANTS[0]) notes.push(`${role} ${s.screen}: no data, skipped`);
          continue;
        }
        const page = await ctx.newPage();
        if (s.setup) {
          await page.addInitScript((v) => sessionStorage.setItem("pz-support", v), s.setup);
        }
        const res = await page.goto(s.path, { waitUntil: "networkidle" });
        if (res?.status() === 404) {
          if (variant === VARIANTS[0]) notes.push(`${role} ${s.screen}: 404, not on main yet`);
          await page.close();
          continue;
        }
        await page.waitForTimeout(300); // let client data settle (SWR, focus moves)
        const landed = new URL(page.url()).pathname;
        if (landed !== s.path && variant === VARIANTS[0]) {
          notes.push(`${role} ${s.screen}: redirected to ${landed} (checked there)`);
        }
        pages++;
        for (const f of await checkPage(page, variant)) {
          findings.push({ role, screen: s.screen, path: s.path, variant: variant.name, ...f });
        }
        await page.close();
      }
    }
    await ctx.close();
  }
  await browser.close();

  await mkdir("test-results", { recursive: true });
  await writeFile("test-results/a11y.json", JSON.stringify({ findings, notes }, null, 2));

  // Group: screen → rule (+ role) → variants, so owners see one line per problem.
  const grouped = new Map<string, Map<string, { f: Finding; variants: Set<string> }>>();
  for (const f of findings) {
    const byRule = grouped.get(f.screen) ?? new Map();
    const key = `${f.rule}|${f.role}`;
    const entry = byRule.get(key) ?? { f, variants: new Set<string>() };
    entry.variants.add(f.variant);
    byRule.set(key, entry);
    grouped.set(f.screen, byRule);
  }
  console.log(`a11y: ${pages} page checks, ${findings.length} finding(s)`);
  for (const [screen, byRule] of grouped) {
    console.log(`\n${screen}`);
    for (const { f, variants } of byRule.values()) {
      console.log(
        `  [${f.impact}] ${f.rule} (${f.role}; ${[...variants].join(", ")}): ${f.help} — ${f.nodes} node(s), e.g. ${f.targets.join(" | ")}`,
      );
    }
  }
  if (notes.length) console.log(`\nnotes: ${notes.join("; ")}`);
  console.log("\nfull report: test-results/a11y.json");
  process.exit(findings.length ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(2);
});
