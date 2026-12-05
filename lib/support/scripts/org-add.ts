/**
 * Admin script: add an organization onboarded in person by our team (PROJECT.md §10, decision #20).
 * No self-service sign-up exists; this is the only way in besides the seed.
 *
 *   pnpm exec tsx --conditions=react-server lib/support/scripts/org-add.ts \
 *     --name "Fundacja Sąsiedzka" --kind foundation \
 *     --topics samotnosc,kryzys --response-hours 24 --hours "mon-fri 09:00-17:00" \
 *     --contact-person "Anna Nowak" --contact-phone "+48 32 000 00 00" \
 *     --dpa-signed --onboarded-by "Tomasz" --admin 600000003
 *
 * --admin / --member take a phone number of an existing user (repeatable).
 */
import "dotenv/config";

import { parseArgs } from "node:util";

import { eq } from "drizzle-orm";

import { db } from "@/db";
import { orgMembers, organizations, profiles, type WorkingHours } from "@/db/schema";
import { normalizePhone } from "@/lib/auth/phone";
import { ORG_KINDS, SUPPORT_TOPICS } from "@/lib/contracts/enums";
import { hmacPhone } from "@/lib/crypto";

const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;

/** "mon-fri 09:00-17:00, sat 10:00-14:00" → WorkingHours */
function parseHours(text: string): WorkingHours {
  const hours: WorkingHours = {};
  for (const part of text
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean)) {
    const m = /^([a-z]{3})(?:-([a-z]{3}))?\s+(\d{2}:\d{2})-(\d{2}:\d{2})$/.exec(part);
    if (!m) throw new Error(`Bad --hours part: "${part}" (expected e.g. "mon-fri 09:00-17:00")`);
    const from = DAY_KEYS.indexOf(m[1] as (typeof DAY_KEYS)[number]);
    const to = m[2] ? DAY_KEYS.indexOf(m[2] as (typeof DAY_KEYS)[number]) : from;
    if (from < 0 || to < 0 || to < from) throw new Error(`Bad day range in "${part}"`);
    for (let i = from; i <= to; i++) hours[DAY_KEYS[i]] = [m[3], m[4]];
  }
  return hours;
}

async function userIdByPhone(phone: string) {
  const e164 = normalizePhone(phone);
  if (!e164) throw new Error(`Not a phone number: ${phone}`);
  const [row] = await db
    .select({ id: profiles.id })
    .from(profiles)
    .where(eq(profiles.phoneHash, hmacPhone(e164)));
  if (!row) throw new Error(`No user with phone ${phone} (they sign in once first)`);
  return row.id;
}

async function main() {
  const { values } = parseArgs({
    options: {
      name: { type: "string" },
      kind: { type: "string", default: "foundation" },
      city: { type: "string", default: "Gliwice" },
      topics: { type: "string", default: "" },
      "response-hours": { type: "string", default: "24" },
      hours: { type: "string" },
      "contact-person": { type: "string" },
      "contact-phone": { type: "string" },
      "dpa-signed": { type: "boolean", default: false },
      "onboarded-by": { type: "string" },
      admin: { type: "string", multiple: true, default: [] },
      member: { type: "string", multiple: true, default: [] },
    },
  });
  if (!values.name) throw new Error("--name is required");
  const kind = values.kind as (typeof ORG_KINDS)[number];
  if (!ORG_KINDS.includes(kind)) throw new Error(`--kind must be one of ${ORG_KINDS.join(", ")}`);
  const topics = values.topics
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean) as (typeof SUPPORT_TOPICS)[number][];
  for (const t of topics) {
    if (!SUPPORT_TOPICS.includes(t)) throw new Error(`Unknown topic "${t}"`);
  }
  const responseHours = Number(values["response-hours"]);
  if (!Number.isInteger(responseHours) || responseHours <= 0) {
    throw new Error("--response-hours must be a positive whole number");
  }
  const members = [
    ...(await Promise.all(values.admin.map(userIdByPhone))).map((id) => ({ id, role: "admin" })),
    ...(await Promise.all(values.member.map(userIdByPhone))).map((id) => ({ id, role: "member" })),
  ] as { id: string; role: "admin" | "member" }[];

  const now = new Date();
  const [org] = await db
    .insert(organizations)
    .values({
      name: values.name,
      kind,
      city: values.city,
      supportTopics: topics,
      contactPerson: values["contact-person"] ?? null,
      contactPhone: values["contact-phone"] ?? null,
      responseHours,
      workingHours: values.hours ? parseHours(values.hours) : null,
      dpaSignedAt: values["dpa-signed"] ? now : null,
      onboardedBy: values["onboarded-by"] ?? null,
      onboardedAt: now,
    })
    .returning({ id: organizations.id });
  if (members.length > 0) {
    await db
      .insert(orgMembers)
      .values(members.map((m) => ({ orgId: org.id, userId: m.id, role: m.role })))
      .onConflictDoNothing();
  }
  if (topics.length > 0 && !values["dpa-signed"]) {
    console.warn(
      "! Handles crisis topics but no --dpa-signed: sign the data processing agreement.",
    );
  }
  console.log(`Added ${values.name} (${kind}) = ${org.id}, ${members.length} member(s).`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
