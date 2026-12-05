import "server-only";

import { and, asc, eq, gt, gte, inArray, lte, ne, sql } from "drizzle-orm";

import { db } from "@/db";
import { eventProposals, eventSignups, events, organizations } from "@/db/schema";

/** Events DB access (PROJECT.md §20). Only lib/events/service.ts and jobs.ts import this. */

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Db = typeof db | Tx;

/** Participants going (helpers don't take a seat). */
const goingCount = sql<number>`(
  select count(*)::int from ${eventSignups} s
  where s.event_id = ${events.id} and s.role = 'participant' and s.status = 'going'
)`;
const helpersGoing = sql<number>`(
  select count(*)::int from ${eventSignups} s
  where s.event_id = ${events.id} and s.role = 'helper' and s.status = 'going'
)`;

const eventCols = {
  id: events.id,
  orgId: events.orgId,
  orgName: organizations.name,
  title: events.title,
  description: events.description,
  placeName: events.placeName,
  address: events.address,
  geo: events.geo,
  startsAt: events.startsAt,
  endsAt: events.endsAt,
  capacity: events.capacity,
  category: events.category,
  accessibility: events.accessibility,
  isFree: events.isFree,
  seniorsTeach: events.seniorsTeach,
  volunteersNeeded: events.volunteersNeeded,
  goingCount,
  helpersGoing,
};

export type EventRow = Awaited<ReturnType<typeof listEvents>>[number];

function eventQuery(d: Db = db) {
  return d
    .select(eventCols)
    .from(events)
    .innerJoin(organizations, eq(organizations.id, events.orgId));
}

/** Events that haven't ended by `from` and start before `to`, soonest first. */
export async function listEvents(from: Date, to?: Date) {
  return eventQuery()
    .where(and(gte(events.endsAt, from), to ? lte(events.startsAt, to) : undefined))
    .orderBy(asc(events.startsAt));
}

export async function getEvents(ids: string[]) {
  if (ids.length === 0) return [];
  return eventQuery().where(inArray(events.id, ids)).orderBy(asc(events.startsAt));
}

export async function getEvent(id: string, d: Db = db) {
  const [row] = await eventQuery(d).where(eq(events.id, id));
  return row;
}

/** Locks the event row so concurrent sign-ups can't both take the last seat. */
export async function lockEvent(tx: Tx, id: string) {
  await tx.select({ id: events.id }).from(events).where(eq(events.id, id)).for("update");
}

// ---- sign-ups ----

export type SignupRow = typeof eventSignups.$inferSelect;

export async function signupsOf(userId: string, eventIds: string[]) {
  if (eventIds.length === 0) return [];
  return db
    .select()
    .from(eventSignups)
    .where(and(eq(eventSignups.userId, userId), inArray(eventSignups.eventId, eventIds)));
}

export async function getSignup(eventId: string, userId: string, d: Db = db) {
  const [row] = await d
    .select()
    .from(eventSignups)
    .where(and(eq(eventSignups.eventId, eventId), eq(eventSignups.userId, userId)));
  return row;
}

export async function upsertSignup(
  tx: Tx,
  values: typeof eventSignups.$inferInsert,
  resetCreatedAt: boolean,
) {
  await tx
    .insert(eventSignups)
    .values(values)
    .onConflictDoUpdate({
      target: [eventSignups.eventId, eventSignups.userId],
      set: {
        role: values.role,
        status: values.status,
        needsCompanion: values.needsCompanion,
        companionAnnouncementId: values.companionAnnouncementId ?? null,
        createdAt: resetCreatedAt ? new Date() : sql`${eventSignups.createdAt}`,
      },
    });
}

export async function updateSignup(
  eventId: string,
  userId: string,
  values: Partial<Pick<SignupRow, "status" | "companionAnnouncementId">>,
  d: Db = db,
) {
  await d
    .update(eventSignups)
    .set(values)
    .where(and(eq(eventSignups.eventId, eventId), eq(eventSignups.userId, userId)));
}

/** First participant on the waitlist (by sign-up time). */
export async function firstWaitlisted(tx: Tx, eventId: string) {
  const [row] = await tx
    .select({ userId: eventSignups.userId })
    .from(eventSignups)
    .where(
      and(
        eq(eventSignups.eventId, eventId),
        eq(eventSignups.role, "participant"),
        eq(eventSignups.status, "waitlist"),
      ),
    )
    .orderBy(asc(eventSignups.createdAt))
    .limit(1);
  return row;
}

/** Upcoming events with a capacity, a free seat and someone waiting. */
export async function eventsWithFreeSeatAndWaitlist(now: Date) {
  return db
    .select({ id: events.id })
    .from(events)
    .where(
      and(
        gt(events.startsAt, now),
        sql`${events.capacity} is not null`,
        sql`${goingCount} < ${events.capacity}`,
        sql`exists (select 1 from ${eventSignups} s where s.event_id = ${events.id}
          and s.role = 'participant' and s.status = 'waitlist')`,
      ),
    );
}

/** Everyone going to events that start in (from, to]. */
export async function goingToEventsStarting(from: Date, to: Date) {
  return db
    .select({
      eventId: events.id,
      userId: eventSignups.userId,
      title: events.title,
      startsAt: events.startsAt,
      placeName: events.placeName,
    })
    .from(eventSignups)
    .innerJoin(events, eq(events.id, eventSignups.eventId))
    .where(
      and(eq(eventSignups.status, "going"), gt(events.startsAt, from), lte(events.startsAt, to)),
    );
}

/** Who helped at past events of each organization (for „you helped there before”). */
export async function pastHelpersByOrg(orgIds: string[], now: Date) {
  if (orgIds.length === 0) return [];
  return db
    .selectDistinct({ orgId: events.orgId, userId: eventSignups.userId })
    .from(eventSignups)
    .innerJoin(events, eq(events.id, eventSignups.eventId))
    .where(
      and(
        inArray(events.orgId, orgIds),
        eq(eventSignups.role, "helper"),
        eq(eventSignups.status, "going"),
        lte(events.endsAt, now),
      ),
    );
}

/** Helpers signed up (any status but cancelled) per event. */
export async function helperIdsOf(eventIds: string[]) {
  if (eventIds.length === 0) return [];
  return db
    .select({ eventId: eventSignups.eventId, userId: eventSignups.userId })
    .from(eventSignups)
    .where(and(inArray(eventSignups.eventId, eventIds), ne(eventSignups.status, "cancelled")));
}

// ---- proposals ----

export async function insertProposal(values: typeof eventProposals.$inferInsert) {
  const [row] = await db.insert(eventProposals).values(values).returning();
  return row;
}

export async function listProposalsBySenior(seniorId: string) {
  return db
    .select()
    .from(eventProposals)
    .where(eq(eventProposals.seniorId, seniorId))
    .orderBy(sql`${eventProposals.createdAt} desc`);
}
