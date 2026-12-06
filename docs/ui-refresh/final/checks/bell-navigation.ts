/* Run: npx tsx docs/ui-refresh/final/checks/bell-navigation.ts (dev server on :3203). */
/* Regression: open the bell, follow a link, the new page must be usable (not inert).
 * Mark-read is intercepted (fake 200), so seeded demo people's notifications stay unread. */
import { chromium } from "playwright";
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  let fails = 0;
  const cases: [string, string, string, number][] = [
    ["600 000 002", "standard.light.1", "/wydarzenia", 390],
    ["600 000 003", "prosty.light.3", "/", 390],
    ["600 000 002", "standard.dark.1", "/ogloszenia", 1024],
  ];
  for (const [phone, prefs, start, w] of cases) {
    for (const how of ["click", "keyboard"] as const) {
      const ctx = await b.newContext({
        baseURL: "http://localhost:3203",
        viewport: { width: w, height: 844 },
      });
      await ctx.addInitScript("window.__name = (f) => f;");
      await ctx.request.post("/api/auth/phone/send", { data: { phone } });
      await ctx.request.post("/api/auth/phone/verify", { data: { phone, code: "000000" } });
      await ctx.addCookies([{ name: "pz_prefs", value: prefs, url: "http://localhost:3203" }]);
      const p = await ctx.newPage();
      let intercepted = 0;
      await p.route("**/api/notifications/read", (r) => {
        intercepted++;
        return r.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ data: { updated: 0 } }),
        });
      });
      await p.goto(start, { waitUntil: "networkidle" });
      await p.waitForTimeout(800);
      const bell = p.locator('button[aria-controls="notifications-dialog"]:visible').first();
      await bell.click();
      await p.waitForTimeout(400);
      const link = p.locator("#notifications-dialog a[href]").first();
      if (!(await link.count())) {
        console.log(prefs, start, how, "SKIP no notification links");
        await ctx.close();
        continue;
      }
      const href = await link.getAttribute("href");
      if (how === "click") await link.click();
      else {
        await link.focus();
        await p.keyboard.press("Enter");
      }
      await p.waitForURL(
        (u) => u.pathname + u.search === href || u.pathname === href!.split("?")[0],
        { timeout: 10000 },
      );
      await p.waitForLoadState("networkidle");
      await p.waitForTimeout(1000);
      const r = await p.evaluate(() => {
        const open = [...document.querySelectorAll("dialog")].filter(
          (d) => (d as HTMLDialogElement).open,
        ).length;
        const main = document.querySelector("main");
        const vis = (e: HTMLElement) =>
          e.getBoundingClientRect().height > 0 && !e.closest("dialog") && !e.closest("header");
        const all = [
          ...(main?.querySelectorAll<HTMLElement>("button:not([disabled]), a[href]") ?? []),
        ].filter(vis);
        const btn =
          all.find((e) => e.dataset.variant === "primary") ??
          all.find((e) => e.tagName === "BUTTON") ??
          all[0];
        btn?.scrollIntoView({ block: "center" });
        if (!btn) return { open, ok: false, why: "no button in main" };
        btn.focus();
        const focused = document.activeElement === btn;
        const rc = btn.getBoundingClientRect();
        const hit = document.elementFromPoint(rc.left + rc.width / 2, rc.top + rc.height / 2);
        const clickable = !!hit && (hit === btn || btn.contains(hit));
        return {
          open,
          ok: focused && clickable && open === 0,
          focused,
          clickable,
          label: btn.textContent?.trim().slice(0, 30),
        };
      });
      // Tab must move focus somewhere on the new page.
      await p.keyboard.press("Tab");
      const tabbed = await p.evaluate(() => document.activeElement !== document.body);
      const ok = r.ok && tabbed;
      if (!ok) fails++;
      console.log(
        ok ? "OK  " : "FAIL",
        prefs,
        w,
        start,
        "→",
        href,
        how,
        JSON.stringify(r),
        "tab:",
        tabbed,
        "markRead intercepted:",
        intercepted,
      );
      // Backdrop close (Standard only): reopen, click outside the sheet.
      if (how === "click") {
        await p.evaluate(() => window.scrollTo(0, 0));
        await p.locator('button[aria-controls="notifications-dialog"]:visible').first().click();
        await p.waitForTimeout(300);
        const d = p.locator("dialog[open]");
        if (await d.count()) {
          // Click the backdrop: a point outside the sheet / panel.
          const box = (await p.locator("dialog[open]").boundingBox())!;
          await p.mouse.click(box.x > 20 ? 10 : 10, Math.max(5, box.y - 20));
          await p.waitForTimeout(300);
          const still = (await p.locator("dialog[open]").count()) > 0;
          const back = await p.evaluate(() =>
            document.activeElement?.getAttribute("aria-controls"),
          );
          if (still) fails++;
          console.log(
            still ? "FAIL" : "OK  ",
            "backdrop closes:",
            !still,
            "focus back on bell:",
            back === "notifications-dialog",
          );
        }
      }
      await ctx.close();
    }
  }
  await b.close();
  console.log(fails ? `${fails} failure(s)` : "bell navigation: all OK");
  process.exit(fails ? 1 : 0);
})();
