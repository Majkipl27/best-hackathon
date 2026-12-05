import "server-only";

import { and, asc, desc, eq, inArray, isNotNull, isNull, lte, sql } from "drizzle-orm";

import { db } from "@/db";
import { orgMembers, organizations, supportContacts, supportResources } from "@/db/schema";
import type { SupportTopic } from "@/lib/types";

/** Support DB access (PROJECT.md §20). Only lib/support/service.ts and jobs.ts import this. */

export async function listResources(topic?: SupportTopic) {
  return db
    .select()
    .from(supportResources)
    .where(topic ? inArray(supportResources.topic, ["all", topic]) : undefined)
    .orderBy(asc(supportResources.sortOrder), asc(supportResources.name));
}

/**
 * Organizations competent for a topic (set at onboarding), least busy first
 * (fewest open contacts), then the fastest agreed response time.
 */
export async function orgsForTopic(topic: SupportTopic, city: string) {
  const openCount = sql<number>`(
    select count(*)::int from ${supportContacts} c
    where c.org_id = ${organizations.id} and c.status = 'new'
  )`;
  return db
    .select({
      id: organizations.id,
      name: organizations.name,
      responseHours: organizations.responseHours,
      workingHours: organizations.workingHours,
      openCount,
    })
    .from(organizations)
    .where(
      and(
        sql`${topic} = any(${organizations.supportTopics})`,
        sql`lower(${organizations.city}) = lower(${city})`,
      ),
    )
    .orderBy(asc(openCount), asc(organizations.responseHours));
}

export async function getOrg(id: string) {
  const [row] = await db.select().from(organizations).where(eq(organizations.id, id));
  return row;
}

/** An open contact for the same senior and topic (double tap, or asked again). */
export async function openContact(seniorId: string, topic: SupportTopic) {
  const [row] = await db
    .select()
    .from(supportContacts)
    .where(
      and(
        eq(supportContacts.seniorId, seniorId),
        eq(supportContacts.topic, topic),
        eq(supportContacts.status, "new"),
      ),
    )
    .orderBy(desc(supportContacts.createdAt))
    .limit(1);
  return row;
}

export async function insertContact(values: typeof supportContacts.$inferInsert) {
  const [row] = await db.insert(supportContacts).values(values).returning();
  return row;
}

// ---- jobs ----

/** Open contacts past due that the foundation hasn't been reminded about. */
export async function overdueUnreminded(now: Date) {
  return db
    .select()
    .from(supportContacts)
    .where(
      and(
        eq(supportContacts.status, "new"),
        lte(supportContacts.dueAt, now),
        isNull(supportContacts.remindedAt),
      ),
    );
}

/** Open contacts already reminded but not escalated yet. */
export async function remindedUnescalated() {
  return db
    .select()
    .from(supportContacts)
    .where(
      and(
        eq(supportContacts.status, "new"),
        isNotNull(supportContacts.remindedAt),
        isNull(supportContacts.escalatedAt),
      ),
    );
}

export async function markContact(id: string, values: { remindedAt?: Date; escalatedAt?: Date }) {
  await db.update(supportContacts).set(values).where(eq(supportContacts.id, id));
}

export async function memberIds(orgIds: string[]) {
  if (orgIds.length === 0) return [];
  return db
    .select({ orgId: orgMembers.orgId, userId: orgMembers.userId })
    .from(orgMembers)
    .where(inArray(orgMembers.orgId, orgIds));
}

/** The city coordinator = members of organizations of kind 'city'. */
export async function cityCoordinatorIds() {
  const rows = await db
    .select({ userId: orgMembers.userId })
    .from(orgMembers)
    .innerJoin(organizations, eq(organizations.id, orgMembers.orgId))
    .where(eq(organizations.kind, "city"));
  return [...new Set(rows.map((r) => r.userId))];
}
