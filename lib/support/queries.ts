import "server-only";

import { and, asc, desc, eq, inArray, isNotNull, isNull, lte, or, sql } from "drizzle-orm";

import { db } from "@/db";
import {
  events,
  orgMembers,
  organizations,
  profiles,
  reports,
  supportContacts,
  supportResources,
} from "@/db/schema";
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

// ---- organization panel: call-back requests ----

const contactCols = {
  id: supportContacts.id,
  orgId: supportContacts.orgId,
  topic: supportContacts.topic,
  firstName: profiles.firstName,
  phoneEnc: profiles.phoneEnc,
  consentAt: supportContacts.consentAt,
  dueAt: supportContacts.dueAt,
  status: supportContacts.status,
  remindedAt: supportContacts.remindedAt,
  escalatedAt: supportContacts.escalatedAt,
};

/**
 * The org's own call-back requests; with `escalated` also every escalated one (the city
 * coordinator). Open first, then by due time.
 */
export async function listContactsForOrg(orgId: string, escalated: boolean) {
  return db
    .select(contactCols)
    .from(supportContacts)
    .innerJoin(profiles, eq(profiles.id, supportContacts.seniorId))
    .where(
      escalated
        ? or(eq(supportContacts.orgId, orgId), isNotNull(supportContacts.escalatedAt))
        : eq(supportContacts.orgId, orgId),
    )
    .orderBy(sql`${supportContacts.status} = 'new' desc`, asc(supportContacts.dueAt));
}

export async function getContact(id: string) {
  const [row] = await db
    .select(contactCols)
    .from(supportContacts)
    .innerJoin(profiles, eq(profiles.id, supportContacts.seniorId))
    .where(eq(supportContacts.id, id));
  return row;
}

export async function setContactStatus(id: string, status: "contacted" | "closed") {
  await db.update(supportContacts).set({ status }).where(eq(supportContacts.id, id));
}

// ---- organization panel: reports („Zgłoś problem”) ----

const reporter = sql`reporter`;
const target = sql`target`;

const reportCols = {
  id: reports.id,
  createdAt: reports.createdAt,
  reason: reports.reason,
  reporterFirstName: sql<string>`${reporter}.first_name`,
  targetFirstName: sql<string>`${target}.first_name`,
  targetId: reports.targetId,
  connectionId: reports.connectionId,
  eventId: reports.eventId,
  eventTitle: events.title,
  eventOrgId: events.orgId,
  reviewedAt: reports.reviewedAt,
};

function reportQuery() {
  return db
    .select(reportCols)
    .from(reports)
    .innerJoin(sql`profiles as ${reporter}`, sql`${reporter}.id = ${reports.reporterId}`)
    .innerJoin(sql`profiles as ${target}`, sql`${target}.id = ${reports.targetId}`)
    .leftJoin(events, eq(events.id, reports.eventId));
}

/** All reports (city coordinator) or only those about this org's events. Unreviewed first. */
export async function listReports(orgId: string | null) {
  return reportQuery()
    .where(orgId ? eq(events.orgId, orgId) : undefined)
    .orderBy(sql`${reports.reviewedAt} is null desc`, desc(reports.createdAt));
}

export async function getReport(id: string) {
  const [row] = await reportQuery().where(eq(reports.id, id));
  return row;
}

export async function markReportReviewed(id: string) {
  await db.update(reports).set({ reviewedAt: new Date() }).where(eq(reports.id, id));
}
