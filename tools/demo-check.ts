/**
 * Fresh-clone demo check (M8): is this machine ready to show the demo?
 *
 *   pnpm demo:check            # app must be running (pnpm build && pnpm start, or pnpm dev)
 *   DEMO_URL=http://localhost:3001 pnpm demo:check
 *
 * Checks: Node ≥ 24, .env present with the required variables, no AI keys needed, the database
 * reachable with every migration applied and the demo seed loaded, the app answering, Halina
 * (senior, Prosty) and Kuba (volunteer, Młody) signing in with 000000, Kuba having
 * „Ogłoszenia w okolicy” and events. Reads only. Prints PASS / FAIL per line, exit 1 on a FAIL.
 */
import "dotenv/config";

import { existsSync, readFileSync } from "node:fs";

import postgres from "postgres";

const BASE = (process.env.DEMO_URL ?? "http://localhost:3000").replace(/\/$/, "");
let failed = 0;

function report(ok: boolean, what: string, hint = "") {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}${!ok && hint ? `\n      → ${hint}` : ""}`);
}

async function signIn(phone: string) {
  const res = await fetch(`${BASE}/api/auth/phone/verify`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ phone, code: "000000" }),
  });
  const cookie = (res.headers.getSetCookie?.() ?? []).map((c) => c.split(";")[0]).join("; ");
  const json = (await res.json().catch(() => ({}))) as {
    data?: { profile?: { firstName: string; preset: string } };
  };
  return { ok: res.ok, cookie, profile: json.data?.profile };
}

async function get<T>(path: string, cookie: string): Promise<T | undefined> {
  const res = await fetch(`${BASE}${path}`, { headers: { cookie } });
  const json = (await res.json().catch(() => ({}))) as { data?: T };
  return res.ok ? json.data : undefined;
}

async function main() {
  console.log(`demo check against ${BASE}\n`);

  const major = Number(process.versions.node.split(".")[0]);
  report(
    major >= 24,
    `Node ${process.versions.node} (need ≥ 24)`,
    "install Node 24, see README → Setup problems",
  );

  report(existsSync(".env"), ".env exists", "cp .env.example .env");
  const missing = ["DATABASE_URL", "BETTER_AUTH_SECRET", "HMAC_SECRET", "CONTACT_ENC_KEY"].filter(
    (k) => !process.env[k],
  );
  report(missing.length === 0, "required variables set", `missing in .env: ${missing.join(", ")}`);
  console.log(
    `info  AI keys: ${process.env.ANTHROPIC_API_KEY ? "set" : "not set (fallbacks: rule-based interview, template texts)"}`,
  );

  // Database: reachable, every migration applied, demo seed present.
  if (process.env.DATABASE_URL) {
    const sql = postgres(process.env.DATABASE_URL, { max: 1, connect_timeout: 5 });
    try {
      const journal = JSON.parse(readFileSync("db/migrations/meta/_journal.json", "utf8")) as {
        entries: unknown[];
      };
      const [m] = await sql`select count(*)::int as n from drizzle.__drizzle_migrations`;
      report(
        m.n === journal.entries.length,
        `migrations applied: ${m.n} / ${journal.entries.length}`,
        "pnpm db:migrate",
      );
      const [p] = await sql`select count(*)::int as n from profiles`;
      const [h] = await sql`select count(*)::int as n from profiles where first_name = 'Halina'`;
      const [e] = await sql`select count(*)::int as n from events where starts_at > now()`;
      report(p.n >= 20 && h.n === 1, `demo seed loaded (${p.n} people)`, "pnpm db:reset-demo");
      report(
        e.n > 0,
        `upcoming events: ${e.n}`,
        "pnpm db:reset-demo (dates are relative to seeding)",
      );
    } catch (err) {
      report(
        false,
        "database reachable",
        `docker compose up -d --wait (${(err as Error).message})`,
      );
    } finally {
      await sql.end();
    }
  }

  // The app.
  const health = await fetch(`${BASE}/api/health`)
    .then((r) => r.ok)
    .catch(() => false);
  report(
    health,
    "app answers /api/health",
    "pnpm build && pnpm start (or pnpm dev) in another terminal",
  );
  if (!health) return;

  const halina = await signIn("600 000 001");
  report(
    halina.ok && halina.profile?.firstName === "Halina",
    `Halina signs in with 000000 (preset ${halina.profile?.preset ?? "?"})`,
    "pnpm db:reset-demo, then restart the app",
  );
  report(
    halina.profile?.preset === "prosty",
    "Halina sees Prosty",
    "the seed was changed: pnpm db:reset-demo",
  );

  const kuba = await signIn("600 000 002");
  report(kuba.ok && kuba.profile?.firstName === "Kuba", "Kuba signs in with 000000");
  const nearby = await get<unknown[]>("/api/announcements/nearby", kuba.cookie);
  report((nearby?.length ?? 0) > 0, `Kuba sees ${nearby?.length ?? 0} announcements nearby`);
  const events = await get<unknown[]>("/api/events", kuba.cookie);
  report((events?.length ?? 0) > 0, `events list: ${events?.length ?? 0}`);
}

main()
  .catch((err) => {
    failed++;
    console.error(err);
  })
  .finally(() => {
    console.log(
      failed
        ? `\n${failed} check(s) failed.`
        : `\nAll good. Now by hand: README → „Demo check on a fresh laptop”, step 4.`,
    );
    process.exit(failed ? 1 : 0);
  });
