import "dotenv/config";

import { readFile } from "node:fs/promises";
import path from "node:path";

import { eq, getTableName, sql } from "drizzle-orm";
import { PgTable } from "drizzle-orm/pg-core";
import type { z } from "zod";

import { districtCenter, fuzzPoint } from "../../lib/account/districts";
import { loadSeedEmbeddings } from "../../lib/ai/seed-embeddings";
import { normalizePhone, tempEmail } from "../../lib/auth/phone";
import { encrypt, hmacPhone } from "../../lib/crypto";
import * as schema from "../schema";
import { DEFAULT_CATEGORIES } from "./defaults";
import { SEED_FILES, type SeedData } from "./format";
import { atDay, daysAgo, seededRandom, seedId } from "./ids";

/**
 * Seed runner: `pnpm db:seed` (Foundation). Wipes every table and loads db/seed-data/*.json
 * (format: db/seed/format.ts). Same input → same ids and points, so it doubles as a demo reset.
 * `pnpm db:seed --check` only validates the files.
 */

/** SEED_DATA_DIR overrides the folder (e.g. to test another data set). */
const DATA_DIR = process.env.SEED_DATA_DIR ?? path.join(process.cwd(), "db/seed-data");
type Point = { x: number; y: number };

async function loadFiles(): Promise<{ data: SeedData; found: string[]; errors: string[] }> {
  const data = {} as Record<string, unknown>;
  const found: string[] = [];
  const errors: string[] = [];
  for (const [file, fileSchema] of Object.entries(SEED_FILES)) {
    let raw: string;
    try {
      raw = await readFile(path.join(DATA_DIR, file), "utf8");
    } catch {
      data[file] = [];
      continue;
    }
    found.push(file);
    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch (e) {
      errors.push(`${file}: not valid JSON (${(e as Error).message})`);
      continue;
    }
    const parsed = (fileSchema as z.ZodType).safeParse(json);
    if (!parsed.success) {
      for (const i of parsed.error.issues)
        errors.push(`${file}: [${i.path.join(".")}] ${i.message}`);
      continue;
    }
    data[file] = parsed.data;
  }
  return { data: data as SeedData, found, errors };
}

/** Every key reference must point at a row that exists. */
function checkReferences(d: SeedData): string[] {
  const errors: string[] = [];
  const keys = (rows: { key: string }[]) => new Set(rows.map((r) => r.key));
  const people = keys(d["people.json"]);
  const orgs = keys(d["organizations.json"]);
  const events = keys(d["events.json"]);
  const anns = keys(d["announcements.json"]);
  const cats = new Set(
    (d["categories.json"].length ? d["categories.json"] : DEFAULT_CATEGORIES).map((c) => c.slug),
  );
  const need = (set: Set<string>, value: string | undefined, where: string, what: string) => {
    if (value !== undefined && !set.has(value)) errors.push(`${where}: unknown ${what} "${value}"`);
  };
  const dupes = (file: string, rows: { key: string }[]) => {
    const seen = new Set<string>();
    for (const r of rows) {
      if (seen.has(r.key)) errors.push(`${file}: duplicate key "${r.key}"`);
      seen.add(r.key);
    }
  };
  for (const [file, rows] of Object.entries(d)) {
    if (file !== "categories.json") dupes(file, rows as { key: string }[]);
  }

  const phones = new Map<string, string>();
  for (const p of d["people.json"]) {
    const e164 = normalizePhone(p.phone);
    if (!e164) errors.push(`people.json ${p.key}: phone "${p.phone}" is not valid`);
    else if (phones.has(e164))
      errors.push(`people.json ${p.key}: same phone as ${phones.get(e164)}`);
    else phones.set(e164, p.key);
    for (const c of p.volunteer?.categories ?? [])
      need(cats, c, `people.json ${p.key}`, "category");
  }
  for (const o of d["organizations.json"]) {
    for (const m of o.members) need(people, m.person, `organizations.json ${o.key}`, "person");
  }
  for (const e of d["events.json"]) {
    need(orgs, e.org, `events.json ${e.key}`, "org");
    need(people, e.createdBy, `events.json ${e.key}`, "person");
    for (const s of e.signups) need(people, s.person, `events.json ${e.key}`, "person");
  }
  for (const a of d["announcements.json"]) {
    need(people, a.senior, `announcements.json ${a.key}`, "person");
    need(cats, a.category, `announcements.json ${a.key}`, "category");
    need(events, a.event, `announcements.json ${a.key}`, "event");
  }
  for (const c of d["connections.json"]) {
    need(anns, c.announcement, `connections.json ${c.key}`, "announcement");
    need(people, c.helper, `connections.json ${c.key}`, "person");
    for (const m of c.messages) need(people, m.from, `connections.json ${c.key}`, "person");
    for (const x of c.confirmations) need(people, x.person, `connections.json ${c.key}`, "person");
  }
  for (const p of d["event-proposals.json"]) {
    need(people, p.senior, `event-proposals.json ${p.key}`, "person");
    need(orgs, p.org, `event-proposals.json ${p.key}`, "org");
    need(events, p.event, `event-proposals.json ${p.key}`, "event");
  }
  return errors;
}

function placeIn(district: string, seedKey: string): Point {
  const p = fuzzPoint(districtCenter(district), seededRandom(seedKey));
  return { x: p.lng, y: p.lat };
}

async function insertAll(d: SeedData) {
  const { db } = await import("../index");
  const now = new Date();
  const person = (k: string) => seedId("person", k);
  const org = (k: string) => seedId("org", k);
  const event = (k: string) => seedId("event", k);
  const ann = (k: string) => seedId("announcement", k);
  const conn = (k: string) => seedId("connection", k);

  const tables = (Object.values(schema) as unknown[])
    .filter((t): t is PgTable => t instanceof PgTable)
    .map((t) => `"${getTableName(t)}"`);

  let embedded = 0;
  await db.transaction(async (tx) => {
    await tx.execute(sql.raw(`TRUNCATE ${tables.join(", ")} RESTART IDENTITY CASCADE`));

    // categories (ids 1..n in file order)
    const cats = d["categories.json"].length ? d["categories.json"] : DEFAULT_CATEGORIES;
    const catRows = await tx.insert(schema.helpCategories).values(cats).returning();
    const catId = new Map(catRows.map((c) => [c.slug, c.id]));

    // people + volunteer settings
    const people = d["people.json"];
    const personDistrict = new Map(people.map((p) => [p.key, p.district]));
    if (people.length) {
      await tx.insert(schema.profiles).values(
        people.map((p) => {
          const e164 = normalizePhone(p.phone)!;
          const phoneHash = hmacPhone(e164);
          return {
            id: person(p.key),
            firstName: p.firstName,
            district: p.district,
            geo: placeIn(p.district, `person:${p.key}`),
            isSenior: p.isSenior,
            canHelp: p.canHelp,
            ageRange: p.ageRange,
            preset: p.preset,
            theme: p.theme,
            fontScale: p.fontScale,
            voiceMode: p.voiceMode,
            addressForm: p.addressForm,
            phoneHash,
            email: tempEmail(phoneHash),
            phoneEnc: encrypt(e164),
            phoneVerified: true,
            onboardingDone: p.onboardingDone,
            createdAt: daysAgo(now, 60),
          };
        }),
      );
      const vols = people.filter((p) => p.volunteer);
      if (vols.length) {
        await tx.insert(schema.volunteerSettings).values(
          vols.map((p) => ({
            userId: person(p.key),
            categories: p.volunteer!.categories.map((s) => catId.get(s)!),
            availability: p.volunteer!.availability,
            maxDistanceKm: p.volunteer!.maxDistanceKm,
            suggestFrequency: p.volunteer!.suggestFrequency,
            acceptsUrgent: p.volunteer!.acceptsUrgent,
            acceptsPhoneHelp: p.volunteer!.acceptsPhoneHelp,
          })),
        );
      }
    }

    // organizations + members
    const orgs = d["organizations.json"];
    if (orgs.length) {
      await tx.insert(schema.organizations).values(
        orgs.map((o) => ({
          id: org(o.key),
          name: o.name,
          kind: o.kind,
          supportTopics: o.supportTopics,
          contactPerson: o.contactPerson,
          contactPhone: o.contactPhone,
          responseHours: o.responseHours,
          workingHours: o.workingHours,
          dpaSignedAt: daysAgo(now, 30),
          onboardedBy: "seed",
          onboardedAt: daysAgo(now, 30),
        })),
      );
      const members = orgs.flatMap((o) =>
        o.members.map((m) => ({ orgId: org(o.key), userId: person(m.person), role: m.role })),
      );
      if (members.length) await tx.insert(schema.orgMembers).values(members);
    }

    // events
    const events = d["events.json"];
    if (events.length) {
      await tx.insert(schema.events).values(
        events.map((e) => {
          const startsAt = atDay(now, e.day, e.time);
          return {
            id: event(e.key),
            orgId: org(e.org),
            createdBy: e.createdBy ? person(e.createdBy) : null,
            title: e.title,
            description: e.description,
            placeName: e.placeName,
            address: e.address,
            geo: placeIn(e.district, `event:${e.key}`),
            startsAt,
            endsAt: new Date(startsAt.getTime() + e.durationMinutes * 60_000),
            capacity: e.capacity,
            category: e.category,
            accessibility: e.accessibility,
            isFree: e.isFree,
            seniorsTeach: e.seniorsTeach,
            volunteersNeeded: e.volunteersNeeded,
            createdAt: daysAgo(now, Math.max(14, -e.day + 7)),
          };
        }),
      );
    }

    // announcements
    const anns = d["announcements.json"];
    if (anns.length) {
      await tx.insert(schema.announcements).values(
        anns.map((a) => ({
          id: ann(a.key),
          seniorId: person(a.senior),
          categoryId: catId.get(a.category)!,
          title: a.title,
          description: a.description,
          whenText: a.whenText,
          startsAt: a.day !== undefined ? atDay(now, a.day, a.time) : null,
          district: a.district ?? personDistrict.get(a.senior) ?? "",
          mode: a.mode,
          urgency: a.urgency,
          source: a.source,
          eventId: a.event ? event(a.event) : null,
          status: a.status,
          createdAt: daysAgo(now, a.createdDaysAgo),
        })),
      );
    }

    // pre-computed embeddings (lib/ai/seed-embeddings.json, made once with the key by a human):
    // the demo reset keeps history_score working without any AI call. No file → nothing.
    const emb = await loadSeedEmbeddings(DATA_DIR);
    for (const [k, v] of emb.announcements) {
      await tx
        .update(schema.announcements)
        .set({ embedding: v })
        .where(eq(schema.announcements.id, ann(k)));
    }
    for (const [k, v] of emb.events) {
      await tx
        .update(schema.events)
        .set({ embedding: v })
        .where(eq(schema.events.id, event(k)));
    }
    embedded = emb.announcements.size + emb.events.size;

    // event sign-ups (after announcements, so companion requests can link to theirs)
    const signups = events.flatMap((e) =>
      e.signups.map((s) => {
        const companion = s.needsCompanion
          ? anns.find((a) => a.event === e.key && a.senior === s.person)
          : undefined;
        return {
          eventId: event(e.key),
          userId: person(s.person),
          role: s.role,
          status: s.status,
          needsCompanion: s.needsCompanion,
          companionAnnouncementId: companion ? ann(companion.key) : null,
        };
      }),
    );
    if (signups.length) await tx.insert(schema.eventSignups).values(signups);

    // connections + messages + confirmations + thanks
    const annSenior = new Map(anns.map((a) => [a.key, a.senior]));
    for (const c of d["connections.json"]) {
      const seniorKey = annSenior.get(c.announcement)!;
      const createdAt = daysAgo(now, c.createdDaysAgo);
      await tx.insert(schema.connections).values({
        id: conn(c.key),
        announcementId: ann(c.announcement),
        helperId: person(c.helper),
        seniorId: person(seniorKey),
        status: c.status,
        scheduledFor: c.day !== undefined ? atDay(now, c.day, c.time) : null,
        helperPhoneShared: c.phoneShared,
        seniorPhoneShared: c.phoneShared,
        intro: c.intro,
        createdAt,
      });
      if (c.messages.length) {
        await tx.insert(schema.messages).values(
          c.messages.map((m) => ({
            connectionId: conn(c.key),
            senderId: person(m.from),
            body: m.body,
            createdAt: new Date(now.getTime() - m.minutesAgo * 60_000),
          })),
        );
      }
      if (c.confirmations.length) {
        await tx.insert(schema.confirmations).values(
          c.confirmations.map((x) => ({
            connectionId: conn(c.key),
            userId: person(x.person),
            outcome: x.outcome,
            note: x.note,
            durationMinutes: x.durationMinutes,
          })),
        );
      }
      if (c.thanks) {
        await tx.insert(schema.thanks).values({
          connectionId: conn(c.key),
          fromId: person(seniorKey),
          toId: person(c.helper),
          message: c.thanks.message,
          createdAt: daysAgo(now, c.thanks.daysAgo),
        });
      }
    }

    // event proposals
    const proposals = d["event-proposals.json"];
    if (proposals.length) {
      await tx.insert(schema.eventProposals).values(
        proposals.map((p) => ({
          id: seedId("proposal", p.key),
          seniorId: person(p.senior),
          text: p.text,
          category: p.category,
          canLead: p.canLead,
          status: p.status,
          orgId: p.org ? org(p.org) : null,
          eventId: p.event ? event(p.event) : null,
          createdAt: daysAgo(now, p.createdDaysAgo),
        })),
      );
    }
    // Back-link: an event made from a proposal points at it („Seniorzy uczą”).
    for (const p of proposals.filter((x) => x.event)) {
      await tx
        .update(schema.events)
        .set({ fromProposalId: seedId("proposal", p.key) })
        .where(eq(schema.events.id, event(p.event!)));
    }

    // support resources
    const res = d["support-resources.json"];
    if (res.length) {
      await tx.insert(schema.supportResources).values(
        res.map((r) => ({
          id: seedId("support", r.key),
          topic: r.topic,
          name: r.name,
          phone: r.phone,
          hoursText: r.hoursText,
          is247: r.is247,
          url: r.url,
          sortOrder: r.sortOrder,
          verifiedAt: r.verifiedAt ? new Date(r.verifiedAt) : null,
        })),
      );
    }
  });

  const counts = {
    categories: d["categories.json"].length || DEFAULT_CATEGORIES.length,
    people: d["people.json"].length,
    organizations: d["organizations.json"].length,
    events: d["events.json"].length,
    announcements: d["announcements.json"].length,
    connections: d["connections.json"].length,
    proposals: d["event-proposals.json"].length,
    supportResources: d["support-resources.json"].length,
    embeddings: embedded,
  };
  console.log(
    "seed: done —",
    Object.entries(counts)
      .map(([k, v]) => `${v} ${k}`)
      .join(", "),
  );
}

async function main() {
  const checkOnly = process.argv.includes("--check");
  const { data, found, errors } = await loadFiles();
  console.log(
    `seed: files in db/seed-data: ${found.join(", ") || "none (default categories only)"}`,
  );
  if (!data["categories.json"].length)
    console.log("seed: categories.json missing → default categories");
  errors.push(...(errors.length ? [] : checkReferences(data)));
  if (errors.length) {
    console.error(`seed: ${errors.length} problem(s):\n  ${errors.join("\n  ")}`);
    process.exit(1);
  }
  if (checkOnly) {
    console.log("seed: files are valid");
    return;
  }
  await insertAll(data);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
