/**
 * PWA check (Foundation). Run against a production server: `pnpm build && pnpm start`, then
 *   PWA_URL=http://localhost:3000 pnpm pwa:check
 * Exit code 1 on any failure. Read-only: signs in the seeded senior (fake OTP) and only reads.
 *
 * Checks, Lighthouse-style:
 *  1. Chrome's own installability report (CDP Page.getInstallabilityErrors) is empty, and the
 *     manifest parses without errors (Page.getAppManifest).
 *  2. Manifest fields, and every icon is a PNG of the size it claims; Apple touch icon present.
 *  3. <head>: manifest link, theme-color per theme, apple/mobile web app tags, viewport-fit.
 *  4. The service worker controls the page after a reload.
 *  5. Offline: reloading a page shows the offline fallback (also for a page never visited);
 *     back online, the page reloads by itself into the real screen.
 *  6. Cache Storage holds only the offline page, icons, manifest and /_next/static assets —
 *     nothing from /api/**, no other page.
 *  7. theme-color follows the theme chosen in the app.
 */
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { chromium, type BrowserContext, type Page } from "playwright";

import { pl } from "../lib/copy/pl";
import { THEME_COLORS } from "../lib/pwa";

const BASE = process.env.PWA_URL ?? "http://localhost:3000";
const SENIOR = "600 000 001";

const failures: string[] = [];
function check(ok: boolean, what: string, detail?: unknown) {
  console.log(
    `${ok ? "OK  " : "FAIL"} ${what}${!ok && detail !== undefined ? ` — ${JSON.stringify(detail)}` : ""}`,
  );
  if (!ok) failures.push(what);
}

/**
 * A persistent profile in a fresh temp folder: Chrome refuses to install from incognito-like
 * contexts (Playwright's default), so installability is only meaningful here.
 */
async function launch(): Promise<BrowserContext> {
  const dir = await mkdtemp(path.join(tmpdir(), "pz-pwa-"));
  const opts = { baseURL: BASE, locale: "pl-PL", viewport: { width: 390, height: 844 } };
  try {
    return await chromium.launchPersistentContext(dir, opts);
  } catch {
    return chromium.launchPersistentContext(dir, { ...opts, channel: "chrome" });
  }
}

/** PNG width/height from the IHDR chunk. */
function pngSize(buf: Buffer): [number, number] | null {
  if (buf.length < 24 || buf.toString("ascii", 1, 4) !== "PNG") return null;
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
}

async function cacheContents(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    const out: string[] = [];
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      for (const req of await cache.keys())
        out.push(`${name} ${new URL(req.url).pathname}${new URL(req.url).search}`);
    }
    return out;
  });
}

async function main() {
  const ctx = await launch();

  // 2. Manifest and icons (no session needed).
  const res = await ctx.request.get("/manifest.webmanifest");
  check(
    res.ok() && (res.headers()["content-type"] ?? "").includes("manifest+json"),
    "manifest served as application/manifest+json",
  );
  const m = (await res.json()) as {
    name: string;
    short_name: string;
    lang: string;
    start_url: string;
    display: string;
    theme_color: string;
    background_color: string;
    icons: { src: string; sizes: string; type: string; purpose?: string }[];
  };
  check(
    m.name === pl.app.name && !!m.short_name && m.lang === "pl",
    "manifest name / short_name / lang",
    m,
  );
  check(m.start_url === "/" && m.display === "standalone", "manifest start_url / display");
  check(
    m.theme_color === THEME_COLORS.light && /^#[0-9a-f]{6}$/i.test(m.background_color),
    "manifest colours",
  );
  for (const size of ["192x192", "512x512"]) {
    for (const purpose of ["any", "maskable"]) {
      check(
        m.icons.some((i) => i.sizes === size && (i.purpose ?? "any") === purpose),
        `icon ${size} ${purpose}`,
      );
    }
  }
  for (const icon of [
    ...m.icons,
    { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
  ]) {
    const r = await ctx.request.get(icon.src);
    const size = r.ok() ? pngSize(await r.body()) : null;
    check(
      !!size && `${size[0]}x${size[1]}` === icon.sizes,
      `${icon.src} is a ${icon.sizes} PNG`,
      size,
    );
  }

  // Sign in (fake OTP), then the app.
  const signin = await ctx.request.post("/api/auth/phone/verify", {
    data: { phone: SENIOR, code: "000000" },
  });
  check(signin.ok(), "sign in as the seeded senior");
  const page = ctx.pages()[0] ?? (await ctx.newPage());
  await page.goto("/", { waitUntil: "load" });

  // 3. Head tags.
  const head = await page.evaluate(() => ({
    manifest: document.querySelector('link[rel="manifest"]')?.getAttribute("href"),
    apple: document.querySelector('link[rel="apple-touch-icon"]')?.getAttribute("href"),
    themes: [...document.querySelectorAll('meta[name="theme-color"]')].map((m) =>
      m.getAttribute("media"),
    ),
    capable: document
      .querySelector(
        'meta[name="mobile-web-app-capable"], meta[name="apple-mobile-web-app-capable"]',
      )
      ?.getAttribute("content"),
    title: document
      .querySelector('meta[name="apple-mobile-web-app-title"]')
      ?.getAttribute("content"),
    status: document
      .querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')
      ?.getAttribute("content"),
    viewport: document.querySelector('meta[name="viewport"]')?.getAttribute("content"),
  }));
  check(head.manifest === "/manifest.webmanifest", "link rel=manifest", head.manifest);
  check(!!head.apple?.startsWith("/apple-icon.png"), "apple-touch-icon", head.apple);
  check(
    head.themes.length === 3 && head.themes.some((x) => x?.includes("contrast")),
    "theme-color per theme (3 tags)",
    head.themes,
  );
  check(
    head.capable === "yes" && head.title === pl.app.name && head.status === "default",
    "apple / mobile web app tags",
    head,
  );
  check(!!head.viewport?.includes("viewport-fit=cover"), "viewport-fit=cover", head.viewport);

  // 4. Service worker controls the page after a reload.
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload({ waitUntil: "load" });
  const controlled = await page.evaluate(
    () => navigator.serviceWorker.controller?.scriptURL ?? null,
  );
  check(!!controlled?.endsWith("/sw.js"), "service worker controls the page", controlled);

  // 1. Chrome's installability report.
  const cdp = await ctx.newCDPSession(page);
  const { installabilityErrors } = (await cdp.send("Page.getInstallabilityErrors")) as {
    installabilityErrors: { errorId: string }[];
  };
  check(
    installabilityErrors.length === 0,
    "Chrome: installable (no installability errors)",
    installabilityErrors,
  );
  const manifest = (await cdp.send("Page.getAppManifest")) as {
    errors: { message: string; critical: number }[];
  };
  check(manifest.errors.length === 0, "Chrome: manifest has no errors", manifest.errors);

  // Use the app a little, so data requests happen and static assets get cached.
  for (const p of ["/ogloszenia", "/wydarzenia", "/profil"]) {
    await page.goto(p, { waitUntil: "load" });
    await page.waitForLoadState("networkidle").catch(() => {});
  }

  // 6. Cache Storage audit.
  const cached = await cacheContents(page);
  const allowed =
    /^pomozesz-shell-\S+ (\/offline|\/manifest\.webmanifest|\/icons\/[\w-]+\.png|\/apple-icon\.png|\/_next\/static\/\S+)$/;
  const bad = cached.filter((entry) => !allowed.test(entry));
  check(
    cached.some((e) => e.endsWith(" /offline")),
    "offline page precached",
    cached.length,
  );
  check(
    cached.some((e) => e.includes("/_next/static/")),
    "static assets cached",
  );
  check(!cached.some((e) => e.includes(" /api/")), "no /api/** response in Cache Storage");
  check(bad.length === 0, "nothing else in Cache Storage (no pages, no personal data)", bad);

  // 7. theme-color follows the app's theme.
  for (const theme of ["dark", "contrast", "light"] as const) {
    const colours = await page.evaluate(async (t) => {
      document.documentElement.dataset.theme = t;
      await new Promise((r) => setTimeout(r, 50));
      return [...document.querySelectorAll('meta[name="theme-color"]')].map((m) =>
        m.getAttribute("content"),
      );
    }, theme);
    check(
      colours.length > 0 && colours.every((c) => c === THEME_COLORS[theme]),
      `theme-color follows ${theme}`,
      colours,
    );
  }

  // 5. Offline: reload → fallback; a page never visited → fallback; online → real page again.
  await ctx.setOffline(true);
  await page.reload({ waitUntil: "load" });
  check(
    (await page.locator("h1").textContent()) === pl.offline.title,
    "offline reload shows the fallback page",
  );
  // A page never visited, opened fresh (like launching from the home screen). A new tab: in
  // Playwright's offline emulation, navigating away from the offline document itself races.
  const tab = await ctx.newPage();
  await tab.goto("/historia", { waitUntil: "load" });
  check(
    (await tab.locator("h1").textContent()) === pl.offline.title,
    "offline: an unvisited page shows the fallback too",
  );
  check(
    tab.url().endsWith("/historia"),
    "offline: the address stays the page the senior opened",
    tab.url(),
  );
  await ctx.setOffline(false);
  // The offline page reloads itself on the „online” event; poll until the real screen is there.
  let back: string | null = pl.offline.title;
  for (let i = 0; i < 30 && back === pl.offline.title; i++) {
    await tab.waitForTimeout(500);
    back = await tab
      .locator("h1")
      .first()
      .textContent({ timeout: 2000 })
      .catch(() => pl.offline.title);
  }
  check(back !== pl.offline.title, "back online, the page reloads into the real screen", back);

  await ctx.close();
  console.log(failures.length ? `\n${failures.length} check(s) failed` : "\nAll PWA checks passed");
  process.exit(failures.length ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
