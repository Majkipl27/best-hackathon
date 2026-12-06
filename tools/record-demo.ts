/**
 * Draft of the M9 backup video (pitch/backup-video.md): follows the live demo of
 * pitch/script.md part 3 click by click with Playwright, in two browser windows recorded
 * side by side (left Pani Halina in Prosty + A+, right Kuba in Młody).
 *
 *   # the app, WITHOUT AI keys (fallbacks only; never record with a key):
 *   pnpm build && ANTHROPIC_API_KEY= VOYAGE_API_KEY= pnpm start
 *   pnpm demo:record                      # or: tsx tools/record-demo.ts
 *
 * Env: DEMO_URL (default http://localhost:3000), DEMO_BEAT (pause in ms, default 2800).
 * Needs ffmpeg on PATH (e.g. `brew install ffmpeg`). Output in pitch/video/: halina.mp4,
 * kuba.mp4 and demo-draft.mp4 (1920×1080, both side by side, same timeline).
 * Recording uses Chrome's own screencast (CDP), not Playwright's recordVideo: that needs a
 * Playwright-specific ffmpeg download.
 *
 * People: throw-away copies of Halina and Kuba (random numbers, deleted at the end), so the
 * shared DB and the seeded demo people stay as they are. What differs from the stage demo:
 * no voice (typed answers, nothing read aloud), no real AI (no-key fallback texts), distances
 * from fuzzed throw-away locations, Kuba's history has only this help, and his event
 * invitation has no „znasz to miejsce” (the copy never helped at the library).
 */
import "dotenv/config";

import { execFileSync } from "node:child_process";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import postgres from "postgres";
import {
  chromium,
  type Browser,
  type BrowserContext,
  type CDPSession,
  type Page,
} from "playwright";

const BASE = (process.env.DEMO_URL ?? "http://localhost:3000").replace(/\/$/, "");
const OUT = path.resolve("pitch/video");
const SIZE = { width: 960, height: 1080 };
/** Pause after each visible step, so a viewer can read. */
const BEAT = Number(process.env.DEMO_BEAT ?? 2800);

async function launch(): Promise<Browser> {
  for (const channel of [undefined, "chrome", "msedge"] as const) {
    try {
      return await chromium.launch(channel ? { channel } : {});
    } catch {}
  }
  throw new Error("No browser: run `pnpm exec playwright install chromium` or install Chrome.");
}

/** Visible cursor + a caption bar: Playwright's video has neither. */
const OVERLAY = `
  window.__name = (f) => f;
  addEventListener("DOMContentLoaded", () => {
    const dot = document.createElement("div");
    dot.id = "__cursor";
    dot.style.cssText = "position:fixed;z-index:2147483647;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:rgba(230,60,30,.55);border:2px solid #fff;pointer-events:none;left:-40px;top:-40px;transition:left .25s,top .25s";
    document.documentElement.appendChild(dot);
    addEventListener("mousemove", (e) => { dot.style.left = e.clientX + "px"; dot.style.top = e.clientY + "px"; }, true);
    const cap = document.createElement("div");
    cap.id = "__caption";
    cap.style.cssText = "position:fixed;z-index:2147483646;left:0;right:0;top:0;padding:10px 16px;font:600 22px/1.3 system-ui,sans-serif;color:#fff;background:rgba(20,20,20,.78);pointer-events:none;display:none";
    document.documentElement.appendChild(cap);
    const saved = sessionStorage.getItem("__caption");
    if (saved) { cap.textContent = saved; cap.style.display = "block"; }
  });
`;

/** Chrome screencast → JPEG frames with timestamps (seconds since the epoch). */
type Recorder = {
  name: string;
  frames: { file: string; t: number }[];
  cdp: CDPSession;
  dir: string;
};

async function record(page: Page, name: string): Promise<Recorder> {
  const dir = path.join(OUT, ".tmp", name);
  await mkdir(dir, { recursive: true });
  const cdp = await page.context().newCDPSession(page);
  const rec: Recorder = { name, frames: [], cdp, dir };
  cdp.on(
    "Page.screencastFrame",
    (f: { data: string; sessionId: number; metadata: { timestamp?: number } }) => {
      const file = path.join(dir, `${String(rec.frames.length).padStart(6, "0")}.jpg`);
      rec.frames.push({ file, t: f.metadata.timestamp ?? Date.now() / 1000 });
      void writeFile(file, Buffer.from(f.data, "base64"));
      void cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
    },
  );
  await cdp.send("Page.startScreencast", {
    format: "jpeg",
    quality: 85,
    maxWidth: SIZE.width,
    maxHeight: SIZE.height,
  });
  return rec;
}

/**
 * Frames arrive only when the screen changes: write an ffmpeg concat list where each frame lasts
 * until the next one, starting at the shared `start` so both windows stay on one timeline.
 */
async function render(rec: Recorder, start: number, end: number): Promise<string> {
  await rec.cdp.send("Page.stopScreencast").catch(() => {});
  await new Promise((r) => setTimeout(r, 500)); // last frames written
  const list: string[] = [];
  rec.frames.forEach((f, i) => {
    const from = i === 0 ? start : f.t;
    const to = rec.frames[i + 1]?.t ?? end;
    list.push(`file '${f.file}'`, `duration ${Math.max(0.001, to - from).toFixed(3)}`);
  });
  if (rec.frames.length) list.push(`file '${rec.frames[rec.frames.length - 1].file}'`);
  const listFile = path.join(rec.dir, "list.txt");
  await writeFile(listFile, list.join("\n"));
  const out = path.join(OUT, `${rec.name}.mp4`);
  execFileSync("ffmpeg", [
    "-y",
    "-loglevel",
    "error",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    listFile,
    "-vf",
    `fps=25,scale=${SIZE.width}:${SIZE.height}:force_original_aspect_ratio=decrease,pad=${SIZE.width}:${SIZE.height}:(ow-iw)/2:(oh-ih)/2:white`,
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-crf",
    "24",
    "-preset",
    "medium",
    out,
  ]);
  return out;
}

async function caption(page: Page, text: string) {
  await page.evaluate((t) => {
    sessionStorage.setItem("__caption", t);
    const cap = document.getElementById("__caption");
    if (cap) {
      cap.textContent = t;
      cap.style.display = t ? "block" : "none";
    }
  }, text);
}

const beat = (page: Page, ms = BEAT) => page.waitForTimeout(ms);

async function click(page: Page, name: string | RegExp, role: "button" | "link" = "button") {
  const el = page.getByRole(role, { name }).first();
  await el.scrollIntoViewIfNeeded();
  await el.hover();
  await page.waitForTimeout(350);
  await el.click();
}

async function type(page: Page, label: string | RegExp, text: string) {
  const box = page.getByLabel(label).first();
  await box.scrollIntoViewIfNeeded();
  await box.click();
  await box.pressSequentially(text, { delay: 35 });
}

async function person(
  browser: Browser,
  prefs: string,
  p: Record<string, unknown> & { firstName: string },
  volunteer?: { slugs: string[] },
): Promise<{ ctx: BrowserContext; page: Page; id: string }> {
  const ctx = await browser.newContext({
    baseURL: BASE,
    locale: "pl-PL",
    viewport: SIZE,
  });
  await ctx.addCookies([
    { name: "pz_prefs", value: prefs, domain: new URL(BASE).hostname, path: "/" },
  ]);
  await ctx.addInitScript(OVERLAY);
  const phone = `+4869${String(Math.floor(1e6 + Math.random() * 8e6))}`;
  await ctx.request.post("/api/auth/phone/send", { data: { phone } });
  const v = await ctx.request.post("/api/auth/phone/verify", { data: { phone, code: "000000" } });
  if (!v.ok()) throw new Error(`sign-in failed (${v.status()}): is the app running at ${BASE}?`);
  const me = await ctx.request.patch("/api/me", { data: { ...p, onboardingDone: true } });
  const id = (await me.json()).data.id as string;
  if (volunteer) {
    const cats = (await (await ctx.request.get("/api/categories")).json()).data as {
      id: number;
      slug: string;
    }[];
    await ctx.request.put("/api/me/volunteer-settings", {
      data: {
        categoryIds: cats.filter((c) => volunteer.slugs.includes(c.slug)).map((c) => c.id),
        availability: { morning: true, afternoon: true, evening: false, weekend: true },
        maxDistanceKm: 4,
        suggestFrequency: "daily",
        acceptsUrgent: false,
        acceptsPhoneHelp: true,
      },
    });
  }
  return { ctx, page: await ctx.newPage(), id };
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await launch();
  const sql = process.env.DATABASE_URL ? postgres(process.env.DATABASE_URL) : null;
  const ids: string[] = [];
  const windows: { name: string; ctx: BrowserContext }[] = [];
  let failed: unknown = null;
  const recorders: Recorder[] = [];
  let start = 0;
  try {
    // Both windows start together, so their videos line up in time.
    const track = async (name: string, made: Promise<Awaited<ReturnType<typeof person>>>) => {
      const x = await made;
      windows.push({ name, ctx: x.ctx });
      ids.push(x.id);
      return x;
    };
    const [h, k] = await Promise.all([
      track(
        "halina",
        person(browser, "prosty.light.2", {
          firstName: "Halina",
          district: "Sikornik",
          isSenior: true,
          canHelp: false,
          ageRange: "65+",
          preset: "prosty",
          voiceMode: false, // headless Chrome can't speak; the video is silent anyway
        }),
      ),
      track(
        "kuba",
        person(
          browser,
          "mlody.light.1",
          {
            firstName: "Kuba",
            district: "Sikornik",
            isSenior: false,
            canHelp: true,
            ageRange: "18-34",
            preset: "mlody",
          },
          { slugs: ["telefon-komputer", "rozmowa-telefoniczna", "wydarzenie"] },
        ),
      ),
    ]);
    const H = h.page;
    const K = k.page;
    recorders.push(await record(H, "halina"), await record(K, "kuba"));
    start = Date.now() / 1000;
    await Promise.all([H.goto("/"), K.goto("/ogloszenia?widok=okolica")]);
    await Promise.all([
      caption(H, "Pani Halina, 78 lat — widok Prosty"),
      caption(K, "Kuba, 24 lata — widok Młody"),
    ]);
    await beat(H, 3000);

    // 1–5 Halina: talk → two cards → publish
    await caption(H, "1. Trzy duże kafelki. Pani Halina wybiera „Porozmawiajmy”");
    await beat(H);
    await click(H, /^Porozmawiajmy/, "link");
    await H.waitForURL(/\/rozmowa/);
    await beat(H);
    await click(H, "Zaczynamy");
    await H.getByLabel(/^Odpowiedź/).waitFor();
    await caption(H, "2. Aplikacja pyta, jak się zwracać (w demo: głosem)");
    await beat(H);
    await type(H, /^Odpowiedź/, "Pani Halino");
    await click(H, "Wyślij");
    await H.waitForTimeout(1200);
    await caption(H, "3. Pani Halina opowiada o swoim dniu");
    await type(
      H,
      /^Odpowiedź/,
      "Wnuk jest w Anglii, a ja nie umiem na tym telefonie do niego dzwonić… No i zakupy, woda jest ciężka.",
    );
    await beat(H, 800);
    await click(H, "Wyślij");
    await H.waitForTimeout(1500);
    await caption(H, "4. „Wystarczy” → gotowe ogłoszenia z jej własnych słów");
    await click(H, "Wystarczy");
    await H.getByText(/^Ktoś z sąsiedztwa może/)
      .first()
      .waitFor({ timeout: 20000 });
    await beat(H, 3500);
    await caption(H, "5. „Opublikuj” — nic nie idzie bez jej zgody");
    await click(H, /^Opublikuj/);
    await H.getByText(/Opublikowane/).waitFor();
    await beat(H, 2500);

    // 6–7 Kuba: one suggestion with a reason → Chętnie pomogę → Wyślij
    await caption(K, "6. Kuba dostaje jedną propozycję — z powodem");
    await K.goto("/");
    await K.getByText("Dlaczego Ty?").first().waitFor({ timeout: 15000 });
    await beat(K, 3500);
    await caption(K, "7. „Chętnie pomogę” → gotowa pierwsza wiadomość → „Wyślij”");
    await click(K, "Chętnie pomogę", "link");
    await K.getByText("Pierwsza wiadomość").waitFor();
    await beat(K, 2500);
    await click(K, /^Wyślij$/);
    await K.waitForURL(/\/rozmowy\//);
    const conn = new URL(K.url()).pathname;
    await beat(K);

    // 8 Halina accepts → chat
    await caption(H, "8. „Kuba chętnie pomoże” → „Tak, zgadzam się”");
    await H.goto("/");
    await H.getByRole("link", { name: /chętnie pomoże/ })
      .first()
      .waitFor({ timeout: 15000 });
    await beat(H);
    await click(H, /chętnie pomoże/, "link");
    await H.waitForURL(/\/rozmowy\//);
    await beat(H, 2500);
    await click(H, "Tak, zgadzam się");
    await H.getByText(/Pomoc przyjęta/)
      .first()
      .waitFor();
    await beat(H);
    await caption(K, "Rozmowa — numer telefonu dopiero po zgodzie każdej strony");
    await K.reload();
    await type(K, /^Wiadomość/, "Może w czwartek o 17?");
    await click(K, /^Wyślij$/);
    await caption(H, "Pani Halina odpowiada (w demo: przyciskiem „Mów”)");
    await H.getByText("Może w czwartek o 17?").waitFor({ timeout: 10000 });
    await beat(H);
    await type(H, /^Wiadomość/, "Tak, zapraszam w czwartek.");
    await click(H, /^Wyślij$/);
    await K.getByText("Tak, zapraszam w czwartek.").waitFor({ timeout: 10000 });
    await beat(K, 2500);

    // 9 confirm both sides + Dziękuję
    await caption(K, "9. Po wizycie oboje potwierdzają");
    await click(K, "Czy pomoc się odbyła?", "link");
    await K.waitForURL(/\/potwierdz\//);
    await beat(K);
    await click(K, /^Tak, odbyła się/);
    await K.getByText("1 godz.").first().waitFor();
    await beat(K, 1200);
    await K.getByText("1 godz.").first().click();
    await click(K, /^Zapisz$/);
    await beat(K);
    await H.goto(conn);
    await caption(H, "9. „Czy pomoc się odbyła?” → „Tak” → „Dziękuję”");
    await click(H, "Czy pomoc się odbyła?", "link");
    await H.waitForURL(/\/potwierdz\//);
    await beat(H);
    await click(H, /^Tak, odbyła się/);
    await H.getByRole("button", { name: /^Dziękuję$/ }).waitFor();
    await beat(H);
    await click(H, /^Dziękuję$/);
    await H.getByText(/Podziękowanie wysłane/).waitFor();
    await beat(H, 2500);

    // 10 Kuba's history
    await caption(K, "10. Pomoc trafia do historii Kuby — z podziękowaniem");
    await K.goto("/historia");
    await K.getByText(/Podziękowanie/)
      .first()
      .waitFor({ timeout: 10000 });
    await beat(K, 3500);

    // 11 Halina: bingo + companion + Podaj dalej
    await caption(H, "11. Wydarzenia: bingo, zapis jednym przyciskiem + towarzystwo");
    await H.goto("/wydarzenia");
    await beat(H);
    await click(H, /Bingo w bibliotece/, "link");
    await H.waitForURL(/\/wydarzenia\/.+/);
    await beat(H);
    const companion = H.getByLabel(/Potrzebuję kogoś do towarzystwa/).first();
    await companion.scrollIntoViewIfNeeded();
    await companion.check({ force: true });
    await beat(H, 1000);
    await click(H, /^Zapisz się$/);
    await H.getByText(/Jesteś na liście|rezerwow/i)
      .first()
      .waitFor();
    await beat(H);
    await caption(H, "„Podaj dalej” — link albo kod QR dla znajomych");
    await click(H, /^Podaj dalej$/);
    await beat(H, 1200);
    const qr = H.getByRole("button", { name: /Pokaż kod QR/ });
    if (await qr.count()) {
      await click(H, /Pokaż kod QR/);
      await beat(H, 2500);
    }

    // 12 Kuba's event invitation
    await caption(K, "12. Kuba dostaje zaproszenie na wydarzenie — też z powodem");
    await K.goto("/");
    await beat(K, 3000);
    const see = K.getByRole("link", { name: "Zobacz wydarzenie" });
    if (await see.count()) {
      await see.first().scrollIntoViewIfNeeded();
      await beat(K, 2500);
      await click(K, "Zobacz wydarzenie", "link");
      await beat(K, 2500);
    }

    // 13 same screen, two ages; then contrast + A++
    const event = new URL(H.url()).pathname;
    await caption(H, "13. Ten sam ekran. Inny wiek — inny wygląd");
    await caption(K, "13. Ten sam ekran w widoku Młody");
    await Promise.all([H.goto(event), K.goto(event)]);
    await beat(H, 3500);
    await caption(H, "Wysoki kontrast i największe litery");
    await H.goto("/profil/wyglad");
    for (const name of [/kontrast/i, /^A\+\+/]) {
      const radio = H.getByRole("radio", { name }).first();
      await radio.scrollIntoViewIfNeeded();
      await radio.check({ force: true });
      await H.waitForTimeout(700);
    }
    await beat(H, 1000);
    await H.goto(event);
    await beat(H, 4500);
  } catch (e) {
    failed = e;
  } finally {
    // Each step on its own: a failure here must not hide the first error or skip the clean-up.
    const end = Date.now() / 1000;
    for (const r of recorders) {
      try {
        console.log(`pitch/video/${path.basename(await render(r, start, end))}`);
      } catch (e) {
        console.error(`video ${r.name}:`, (e as Error).message);
      }
    }
    for (const w of windows) await w.ctx.close().catch(() => {});
    await browser.close().catch(() => {});
    if (sql) {
      // Throw-away copies compete with the seeded volunteers for suggestions: remove them.
      if (ids.length) await sql`delete from profiles where id in ${sql(ids)}`.catch(() => {});
      await sql.end();
    }
  }
  if (failed) throw failed;
  try {
    execFileSync("ffmpeg", [
      "-y",
      "-loglevel",
      "error",
      "-i",
      path.join(OUT, "halina.mp4"),
      "-i",
      path.join(OUT, "kuba.mp4"),
      "-filter_complex",
      "[0:v][1:v]hstack=inputs=2[v]",
      "-map",
      "[v]",
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-crf",
      "26",
      "-preset",
      "medium",
      path.join(OUT, "demo-draft.mp4"),
    ]);
    console.log(`pitch/video/demo-draft.mp4 (1920×1080, side by side)`);
  } catch {
    console.log("ffmpeg failed: see pitch/video/halina.mp4 + kuba.mp4");
  }
  await rm(path.join(OUT, ".tmp"), { recursive: true, force: true });
}

void main().catch((e) => {
  console.error(e);
  process.exit(1);
});
