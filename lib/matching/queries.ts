import "server-only";

import {
  and,
  asc,
  desc,
  eq,
  gt,
  gte,
  inArray,
  isNotNull,
  isNull,
  lte,
  ne,
  or,
  sql,
} from "drizzle-orm";

import { db } from "@/db";
import {
  announcements,
  confirmations,
  connections,
  eventSignups,
  events,
  helpCategories,
  messages,
  profiles,
  suggestions,
  thanks,
  volunteerSettings,
} from "@/db/schema";
import type { AnnouncementStatus, ConnectionStatus } from "@/lib/types";

/** Matching DB access (PROJECT.md §20). Only lib/matching/service.ts and jobs.ts import this. */

// ---- announcements ----

const announcementCols = {
  id: announcements.id,
  seniorId: announcements.seniorId,
  categoryId: announcements.categoryId,
  categoryName: helpCategories.namePl,
  title: announcements.title,
  description: announcements.description,
  whenText: announcements.whenText,
  startsAt: announcements.startsAt,
  district: announcements.district,
  mode: announcements.mode,
  urgency: announcements.urgency,
  source: announcements.source,
  eventId: announcements.eventId,
  status: announcements.status,
  createdAt: announcements.createdAt,
  seniorFirstName: profiles.firstName,
  addressForm: profiles.addressForm,
  seniorGeo: profiles.geo,
};

function announcementQuery() {
  return db
    .select(announcementCols)
    .from(announcements)
    .innerJoin(profiles, eq(profiles.id, announcements.seniorId))
    .innerJoin(helpCategories, eq(helpCategories.id, announcements.categoryId));
}

export type AnnouncementRow = Awaited<ReturnType<typeof getAnnouncement>> & {};

export async function getAnnouncement(id: string) {
  const [row] = await announcementQuery().where(eq(announcements.id, id));
  return row;
}

export async function listAnnouncementsBySenior(seniorId: string) {
  return announcementQuery()
    .where(eq(announcements.seniorId, seniorId))
    .orderBy(desc(announcements.createdAt));
}

/** Open announcements with their embeddings, for scoring. */
export async function listOpenAnnouncements() {
  return db
    .select({ ...announcementCols, embedding: announcements.embedding })
    .from(announcements)
    .innerJoin(profiles, eq(profiles.id, announcements.seniorId))
    .innerJoin(helpCategories, eq(helpCategories.id, announcements.categoryId))
    .where(eq(announcements.status, "open"))
    .orderBy(desc(announcements.createdAt));
}

export async function insertAnnouncement(values: typeof announcements.$inferInsert) {
  const [row] = await db.insert(announcements).values(values).returning({ id: announcements.id });
  return row.id;
}

export async function setAnnouncementStatus(id: string, status: AnnouncementStatus) {
  await db.update(announcements).set({ status }).where(eq(announcements.id, id));
}

export async function setAnnouncementEmbedding(id: string, embedding: number[]) {
  await db.update(announcements).set({ embedding }).where(eq(announcements.id, id));
}

/** For lib/matching/check-seed.ts (dev check on the seed). */
export async function profileByFirstName(firstName: string) {
  const [row] = await db
    .select({ id: profiles.id, firstName: profiles.firstName, geo: profiles.geo })
    .from(profiles)
    .where(eq(profiles.firstName, firstName));
  return row;
}

export async function categoryBySlug(slug: string) {
  const [row] = await db
    .select({ id: helpCategories.id, namePl: helpCategories.namePl })
    .from(helpCategories)
    .where(eq(helpCategories.slug, slug));
  return row;
}

export async function categoryIdBySlug(slug: string) {
  const [row] = await db
    .select({ id: helpCategories.id })
    .from(helpCategories)
    .where(eq(helpCategories.slug, slug));
  return row?.id;
}

// ---- volunteers ----

/** Everyone who can help, with settings (null = defaults) and fuzzed location. */
export async function listVolunteers(onlyId?: string) {
  return db
    .select({
      id: profiles.id,
      firstName: profiles.firstName,
      canHelp: profiles.canHelp,
      geo: profiles.geo,
      settings: volunteerSettings,
    })
    .from(profiles)
    .leftJoin(volunteerSettings, eq(volunteerSettings.userId, profiles.id))
    .where(onlyId ? eq(profiles.id, onlyId) : eq(profiles.canHelp, true));
}

export async function getProfileBasics(id: string) {
  const [row] = await db
    .select({
      id: profiles.id,
      firstName: profiles.firstName,
      geo: profiles.geo,
      district: profiles.district,
      phoneEnc: profiles.phoneEnc,
    })
    .from(profiles)
    .where(eq(profiles.id, id));
  return row;
}

/** Completed helps (connection status 'done') of the given helpers, for history and same_senior. */
export async function listHelpHistory(helperIds: string[]) {
  if (helperIds.length === 0) return [];
  return db
    .select({
      helperId: connections.helperId,
      seniorId: connections.seniorId,
      categoryId: announcements.categoryId,
      embedding: announcements.embedding,
    })
    .from(connections)
    .innerJoin(announcements, eq(announcements.id, connections.announcementId))
    .where(and(inArray(connections.helperId, helperIds), eq(connections.status, "done")));
}

// ---- suggestions ----

export async function suggestionsSince(since: Date) {
  return db
    .select({
      volunteerId: suggestions.volunteerId,
      announcementId: suggestions.announcementId,
      eventId: suggestions.eventId,
      urgent: sql<boolean>`coalesce(${announcements.urgency} = 'urgent', false)`,
      sentAt: suggestions.sentAt,
    })
    .from(suggestions)
    .leftJoin(announcements, eq(announcements.id, suggestions.announcementId))
    .where(gte(suggestions.sentAt, since));
}

/** Every (volunteer, announcement|event) pair ever suggested: never the same one twice. */
export async function suggestedPairs() {
  return db
    .select({
      volunteerId: suggestions.volunteerId,
      announcementId: suggestions.announcementId,
      eventId: suggestions.eventId,
    })
    .from(suggestions);
}

// ---- events (read-only, for invitations; event logic lives in lib/events) ----

export async function eventEmbeddings(ids: string[]) {
  if (ids.length === 0) return [];
  return db
    .select({ id: events.id, embedding: events.embedding })
    .from(events)
    .where(and(inArray(events.id, ids), isNotNull(events.embedding)));
}

/** Embeddings of past events the given volunteers helped at (for „similar event”). */
export async function pastHelperEventEmbeddings(helperIds: string[], now: Date) {
  if (helperIds.length === 0) return [];
  return db
    .select({ helperId: eventSignups.userId, embedding: events.embedding })
    .from(eventSignups)
    .innerJoin(events, eq(events.id, eventSignups.eventId))
    .where(
      and(
        inArray(eventSignups.userId, helperIds),
        eq(eventSignups.role, "helper"),
        eq(eventSignups.status, "going"),
        lte(events.endsAt, now),
        isNotNull(events.embedding),
      ),
    );
}

/** Volunteer's live event invitations: not acted on, event still ahead. */
export async function listActiveEventSuggestions(volunteerId: string) {
  return db
    .select({
      id: suggestions.id,
      eventId: suggestions.eventId,
      reasons: suggestions.reasons,
      text: suggestions.text,
      sentAt: suggestions.sentAt,
    })
    .from(suggestions)
    .innerJoin(events, eq(events.id, suggestions.eventId))
    .where(
      and(
        eq(suggestions.volunteerId, volunteerId),
        eq(suggestions.kind, "event"),
        isNull(suggestions.acted),
        gt(events.startsAt, new Date()),
      ),
    )
    .orderBy(desc(suggestions.sentAt));
}

export async function insertSuggestions(rows: (typeof suggestions.$inferInsert)[]) {
  if (rows.length === 0) return [];
  return db.insert(suggestions).values(rows).onConflictDoNothing().returning({
    id: suggestions.id,
    volunteerId: suggestions.volunteerId,
    announcementId: suggestions.announcementId,
    eventId: suggestions.eventId,
  });
}

/** Volunteer's live announcement suggestions: not acted on, announcement still open. */
export async function listActiveSuggestions(volunteerId: string) {
  return db
    .select({
      id: suggestions.id,
      announcementId: suggestions.announcementId,
      reasons: suggestions.reasons,
      text: suggestions.text,
      sentAt: suggestions.sentAt,
    })
    .from(suggestions)
    .innerJoin(announcements, eq(announcements.id, suggestions.announcementId))
    .where(
      and(
        eq(suggestions.volunteerId, volunteerId),
        eq(suggestions.kind, "announcement"),
        isNull(suggestions.acted),
        eq(announcements.status, "open"),
      ),
    )
    .orderBy(desc(suggestions.sentAt));
}

export async function markSuggestionsSeen(ids: string[]) {
  if (ids.length === 0) return;
  await db
    .update(suggestions)
    .set({ seenAt: new Date() })
    .where(and(inArray(suggestions.id, ids), isNull(suggestions.seenAt)));
}

export async function setSuggestionActed(
  volunteerId: string,
  where: { id: string } | { announcementId: string },
  acted: "accepted" | "dismissed",
) {
  const match =
    "id" in where
      ? eq(suggestions.id, where.id)
      : eq(suggestions.announcementId, where.announcementId);
  return db
    .update(suggestions)
    .set({ acted })
    .where(and(eq(suggestions.volunteerId, volunteerId), match))
    .returning({ id: suggestions.id });
}

/** Volunteers who already responded to (or were turned down for) each announcement. */
export async function connectionPairs() {
  return db
    .select({
      helperId: connections.helperId,
      announcementId: connections.announcementId,
      status: connections.status,
    })
    .from(connections);
}

// ---- connections ----

const helper = sql`helper`;
const senior = sql`senior`;

const connectionCols = {
  id: connections.id,
  announcementId: connections.announcementId,
  helperId: connections.helperId,
  seniorId: connections.seniorId,
  status: connections.status,
  scheduledFor: connections.scheduledFor,
  helperPhoneShared: connections.helperPhoneShared,
  seniorPhoneShared: connections.seniorPhoneShared,
  intro: connections.intro,
  createdAt: connections.createdAt,
  helperFirstName: sql<string>`${helper}.first_name`,
  helperPhoneEnc: sql<string | null>`${helper}.phone_enc`,
  seniorFirstName: sql<string>`${senior}.first_name`,
  seniorPhoneEnc: sql<string | null>`${senior}.phone_enc`,
  seniorAddressForm: sql<string | null>`${senior}.address_form`,
  thanksMessage: thanks.message,
  thanksAt: thanks.createdAt,
};

function connectionQuery() {
  return db
    .select(connectionCols)
    .from(connections)
    .innerJoin(sql`profiles as ${helper}`, sql`${helper}.id = ${connections.helperId}`)
    .innerJoin(sql`profiles as ${senior}`, sql`${senior}.id = ${connections.seniorId}`)
    .leftJoin(thanks, eq(thanks.connectionId, connections.id));
}

export type ConnectionRow = Awaited<ReturnType<typeof listConnectionsForUser>>[number];

export async function getConnection(id: string) {
  const [row] = await connectionQuery().where(eq(connections.id, id));
  return row;
}

export async function listConnectionsForUser(userId: string) {
  return connectionQuery()
    .where(or(eq(connections.helperId, userId), eq(connections.seniorId, userId)))
    .orderBy(desc(connections.createdAt));
}

export async function findConnection(announcementId: string, helperId: string) {
  const [row] = await db
    .select({ id: connections.id, status: connections.status })
    .from(connections)
    .where(and(eq(connections.announcementId, announcementId), eq(connections.helperId, helperId)));
  return row;
}

export async function insertConnection(values: typeof connections.$inferInsert) {
  const [row] = await db.insert(connections).values(values).returning({ id: connections.id });
  return row.id;
}

export async function reofferConnection(id: string, intro: string) {
  await db
    .update(connections)
    .set({
      status: "offered",
      intro,
      scheduledFor: null,
      helperPhoneShared: false,
      seniorPhoneShared: false,
      createdAt: new Date(),
    })
    .where(eq(connections.id, id));
}

export async function updateConnection(
  id: string,
  values: Partial<
    Pick<
      typeof connections.$inferInsert,
      "status" | "scheduledFor" | "helperPhoneShared" | "seniorPhoneShared"
    >
  >,
) {
  await db.update(connections).set(values).where(eq(connections.id, id));
}

/** Other connections of an announcement that are still pending or active. */
export async function liveConnectionsOf(announcementId: string, exceptId?: string) {
  return db
    .select({ id: connections.id, helperId: connections.helperId, status: connections.status })
    .from(connections)
    .where(
      and(
        eq(connections.announcementId, announcementId),
        inArray(connections.status, ["offered", "accepted"] satisfies ConnectionStatus[]),
        exceptId ? ne(connections.id, exceptId) : undefined,
      ),
    );
}

export async function confirmationsOf(connectionIds: string[]) {
  if (connectionIds.length === 0) return [];
  return db
    .select({
      connectionId: confirmations.connectionId,
      userId: confirmations.userId,
      outcome: confirmations.outcome,
    })
    .from(confirmations)
    .where(inArray(confirmations.connectionId, connectionIds));
}

// ---- messages ----

export async function listMessages(connectionId: string, after?: Date) {
  return db
    .select()
    .from(messages)
    .where(
      and(
        eq(messages.connectionId, connectionId),
        // created_at has microseconds, the API's ISO strings only milliseconds: compare at ms
        // precision, or polling with after = last createdAt returns that message again.
        after
          ? sql`date_trunc('milliseconds', ${messages.createdAt}) > ${after.toISOString()}::timestamptz`
          : undefined,
      ),
    )
    .orderBy(asc(messages.createdAt))
    .limit(500);
}

export async function lastMessage(connectionId: string) {
  const [row] = await db
    .select({ senderId: messages.senderId, createdAt: messages.createdAt })
    .from(messages)
    .where(eq(messages.connectionId, connectionId))
    .orderBy(desc(messages.createdAt))
    .limit(1);
  return row;
}

export async function insertMessage(values: typeof messages.$inferInsert) {
  const [row] = await db.insert(messages).values(values).returning();
  return row;
}
