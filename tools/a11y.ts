/**
 * Accessibility check (PROJECT.md §12.5): axe on the main screens × light / dark / contrast,
 * plus Prosty at A++. Signs in as a seeded senior and a seeded volunteer with the demo code.
 *
 *   pnpm db:reset-demo && pnpm build && pnpm start     # in one terminal (or pnpm dev)
 *   pnpm test:a11y                                     # in another
 *
 * Env: A11Y_URL (default http://localhost:3000), A11Y_SENIOR / A11Y_VOLUNTEER (seed phones).
 * Browser: Playwright's Chromium if installed (`pnpm exec playwright install chromium`),
 * otherwise the installed Google Chrome or Microsoft Edge.
 * Writes test-results/a11y.json and exits 1 when anything is found.
 */
import { mkdir, writeFile } from "node:fs/promises";

import AxeBuilder from "@axe-core/playwright";
import { chromium, type Browser, type BrowserContext } from "playwright";

const BASE = (process.env.A11Y_URL ?? "http://localhost:3000").replace(/\/$/, "");
const SENIOR = process.env.A11Y_SENIOR ?? "600 000 003"; // Zbigniew: own announcements + accepted and done helps
const VOLUNTEER = process.env.A11Y_VOLUNTEER ?? "600 000 002"; // Kuba
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const VARIANTS = [
  { name: "standard·light", prefs: "standard.light.1" },
  { name: "standard·dark", prefs: "standard.dark.1" },
  { name: "standard·contrast", prefs: "standard.contrast.1" },
  { name: "prosty·light·A++", prefs: "prosty.light.3" },
] as const;

type Finding = {
  role: string;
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

async function signIn(browser: Browser, phone: string): Promise<BrowserContext> {
  const ctx = await browser.newContext({ baseURL: BASE, locale: "pl-PL" });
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

/** Pick real ids from the seeded data so dynamic screens have something to show. */
async function screensFor(role: "senior" | "volunteer", ctx: BrowserContext) {
  const connections = await api<Item[]>(ctx, "/api/connections");
  const events = await api<Item[]>(ctx, "/api/events");
  const anns =
    role === "senior"
      ? await api<Item[]>(ctx, "/api/announcements/mine")
      : await api<Item[]>(ctx, "/api/announcements/nearby");
  const live = connections.find((c) => c.status === "accepted") ?? connections[0];
  const done = connections.find((c) => c.status === "done") ?? live;

  const screens: { screen: string; path: string | null; setup?: string }[] = [
    { screen: "/ogloszenia", path: "/ogloszenia" },
    { screen: "/ogloszenia/[id]", path: anns[0] ? `/ogloszenia/${anns[0].id}` : null },
    { screen: "/rozmowy", path: "/rozmowy" },
    { screen: "/rozmowy/[id]", path: live ? `/rozmowy/${live.id}` : null },
    { screen: "/wydarzenia", path: "/wydarzenia" },
    { screen: "/wydarzenia/[id]", path: events[0] ? `/wydarzenia/${events[0].id}` : null },
    { screen: "/potwierdz/[id]", path: done ? `/potwierdz/${done.id}` : null },
    { screen: "/profil/wyglad", path: "/profil/wyglad" },
  ];
  screens.unshift({ screen: "/", path: "/" });
  if (role === "senior") {
    screens.unshift(
      { screen: "/rozmowa", path: "/rozmowa" },
      {
        screen: "/rozmowa/wsparcie",
        path: "/rozmowa/wsparcie",
        // The support screen reads its topic from sessionStorage (components/interview/hooks.ts).
        setup: JSON.stringify({ topic: "samotnosc", immediateDanger: false }),
      },
      { screen: "/ogloszenia/nowe", path: "/ogloszenia/nowe" },
    );
  }
  return screens;
}

async function main() {
  const browser = await launch();
  const findings: Finding[] = [];
  const skipped: string[] = [];
  let pages = 0;

  for (const [role, phone] of [
    ["signed-out", null],
    ["senior", SENIOR],
    ["volunteer", VOLUNTEER],
  ] as const) {
    const ctx = phone
      ? await signIn(browser, phone)
      : await browser.newContext({ baseURL: BASE, locale: "pl-PL" });
    const screens: { screen: string; path: string | null; setup?: string }[] = phone
      ? await screensFor(role as "senior" | "volunteer", ctx)
      : [
          { screen: "/logowanie", path: "/logowanie" },
          { screen: "/ (signed out)", path: "/" },
        ];
    for (const variant of VARIANTS) {
      await ctx.addCookies([{ name: "pz_prefs", value: variant.prefs, url: BASE }]);
      for (const s of screens) {
        if (!s.path) {
          if (variant === VARIANTS[0]) skipped.push(`${role} ${s.screen} (no data)`);
          continue;
        }
        const page = await ctx.newPage();
        if (s.setup) {
          await page.addInitScript((v) => sessionStorage.setItem("pz-support", v), s.setup);
        }
        await page.goto(s.path, { waitUntil: "networkidle" });
        await page.waitForTimeout(300); // let client data settle (SWR, focus moves)
        const result = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        pages++;
        for (const v of result.violations) {
          findings.push({
            role,
            screen: s.screen,
            path: s.path,
            variant: variant.name,
            rule: v.id,
            impact: v.impact ?? null,
            help: v.help,
            nodes: v.nodes.length,
            targets: v.nodes.slice(0, 3).map((n) => n.target.join(" ")),
          });
        }
        await page.close();
      }
    }
    await ctx.close();
  }
  await browser.close();

  await mkdir("test-results", { recursive: true });
  await writeFile("test-results/a11y.json", JSON.stringify({ findings, skipped }, null, 2));

  // Group: screen → rule → variants (+ roles), so owners see one line per problem.
  const grouped = new Map<string, Map<string, { f: Finding; variants: Set<string> }>>();
  for (const f of findings) {
    const byRule = grouped.get(f.screen) ?? new Map();
    const key = `${f.rule}|${f.role}`;
    const entry = byRule.get(key) ?? { f, variants: new Set<string>() };
    entry.variants.add(f.variant);
    byRule.set(key, entry);
    grouped.set(f.screen, byRule);
  }
  console.log(`a11y: ${pages} page checks, ${findings.length} violation(s)`);
  for (const [screen, byRule] of grouped) {
    console.log(`\n${screen}`);
    for (const { f, variants } of byRule.values()) {
      console.log(
        `  [${f.impact}] ${f.rule} (${f.role}; ${[...variants].join(", ")}): ${f.help} — ${f.nodes} node(s), e.g. ${f.targets[0]}`,
      );
    }
  }
  if (skipped.length) console.log(`\nskipped: ${skipped.join("; ")}`);
  console.log("\nfull report: test-results/a11y.json");
  process.exit(findings.length ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(2);
});
