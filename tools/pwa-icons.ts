/**
 * App icons for the PWA (Foundation). One typographic mark — a white „P?” in Atkinson
 * Hyperlegible Next Bold on the action teal — rendered from SVG to PNG with Playwright's
 * Chromium (already a dev dependency), so no image library is needed.
 *
 *   pnpm icons        → public/icons/icon-{192,512}.png      (purpose "any", rounded)
 *                       public/icons/maskable-{192,512}.png  (purpose "maskable", full bleed,
 *                                                             mark inside the 80 % safe circle)
 *                       app/apple-icon.png                    (180 × 180, full bleed; iOS rounds it)
 *                       public/icons/icon.svg                 (the source mark, for reference)
 *
 * Colours: action teal and white from the final palette (styles/tokens.css on
 * ui-refresh/final, --color-action-primary #0f6e64; white on it ≈ 6:1). Re-run after changing
 * the mark; the PNGs are committed.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { chromium } from "playwright";

const ROOT = process.cwd(); // run from the repo root (pnpm icons)
const TEAL = "#0f6e64";
const WHITE = "#ffffff";
const FONT = path.join(
  ROOT,
  "node_modules/@fontsource/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-700-normal.woff2",
);

type Kind = "any" | "maskable" | "apple";

/**
 * The mark on a 512 grid. `scale` is the glyph size against the tile: „any” fills most of a
 * rounded tile; „maskable” keeps the mark inside the central 80 % circle that launchers may
 * crop to; „apple” sits between the two (iOS rounds the corners itself, no transparency).
 */
function svg(kind: Kind, fontFace = ""): string {
  const fontSize = { any: 300, maskable: 220, apple: 270 }[kind];
  const radius = kind === "any" ? 104 : 0;
  // Optical centre: cap height of Atkinson Next ≈ 0.7 em, so the baseline sits ~0.35 em below
  // the middle; a hair higher because „?” has no descender either.
  const baseline = Math.round(256 + fontSize * 0.34);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  ${fontFace ? `<style>${fontFace}</style>` : ""}
  <rect width="512" height="512" rx="${radius}" fill="${TEAL}"/>
  <text x="256" y="${baseline}" text-anchor="middle" fill="${WHITE}"
        font-family="'Atkinson Hyperlegible Next', sans-serif" font-weight="700"
        font-size="${fontSize}" letter-spacing="-6">P?</text>
</svg>`;
}

async function main() {
  const font = (await readFile(FONT)).toString("base64");
  const fontFace = `@font-face{font-family:'Atkinson Hyperlegible Next';font-weight:700;src:url(data:font/woff2;base64,${font}) format('woff2');}`;

  const out = path.join(ROOT, "public/icons");
  await mkdir(out, { recursive: true });
  // The reference SVG uses the system fallback when the web font isn't there (not used by
  // the app, only documentation of the mark).
  await writeFile(path.join(out, "icon.svg"), svg("any") + "\n");

  const browser = await chromium.launch().catch(() => chromium.launch({ channel: "chrome" }));
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  const targets: { kind: Kind; size: number; file: string }[] = [
    { kind: "any", size: 192, file: "public/icons/icon-192.png" },
    { kind: "any", size: 512, file: "public/icons/icon-512.png" },
    { kind: "maskable", size: 192, file: "public/icons/maskable-192.png" },
    { kind: "maskable", size: 512, file: "public/icons/maskable-512.png" },
    { kind: "apple", size: 180, file: "app/apple-icon.png" },
  ];
  for (const t of targets) {
    await page.setViewportSize({ width: t.size, height: t.size });
    await page.setContent(
      `<!doctype html><html><body style="margin:0;background:transparent">${svg(
        t.kind,
        fontFace,
      ).replace('width="512" height="512"', `width="${t.size}" height="${t.size}"`)}</body></html>`,
    );
    await page.evaluate(() => document.fonts.ready);
    await page.locator("svg").screenshot({
      path: path.join(ROOT, t.file),
      omitBackground: t.kind === "any",
    });
    console.log("wrote", t.file);
  }
  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
