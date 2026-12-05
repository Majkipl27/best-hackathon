import "server-only";

import { and, asc, eq, gte, lte } from "drizzle-orm";

import { db } from "@/db";
import {
  announcements,
  connections,
  events,
  helpCategories,
  interviewSessions,
  profiles,
  type StoredInterviewTurn,
} from "@/db/schema";

/**
 * DB access for the AI area. interview_sessions is ours; the reads of events, announcements
 * and connections are read-only context for prompts (no writes outside our table).
 */

export type InterviewSessionRow = typeof interviewSessions.$inferSelect;

export async function createInterviewSession(userId: string, transcript: StoredInterviewTurn[]) {
  const [row] = await db.insert(interviewSessions).values({ userId, transcript }).returning();
  return row;
}

export async function getInterviewSession(id: string) {
  const [row] = await db.select().from(interviewSessions).where(eq(interviewSessions.id, id));
  return row ?? null;
}

export async function updateInterviewSession(
  id: string,
  values: Partial<Pick<InterviewSessionRow, "status" | "transcript" | "suggestions">>,
) {
  await db.update(interviewSessions).set(values).where(eq(interviewSessions.id, id));
}

export async function categorySlugs() {
  const rows = await db
    .select({ slug: helpCategories.slug, namePl: helpCategories.namePl })
    .from(helpCategories)
    .orderBy(asc(helpCategories.id));
  return rows;
}

/** Upcoming events the interview may point to („W środę jest bingo w bibliotece”). */
export async function upcomingEvents(from: Date, to: Date, limit = 12) {
  return db
    .select({
      id: events.id,
      title: events.title,
      category: events.category,
      placeName: events.placeName,
      startsAt: events.startsAt,
    })
    .from(events)
    .where(and(gte(events.startsAt, from), lte(events.startsAt, to)))
    .orderBy(asc(events.startsAt))
    .limit(limit);
}

export interface IntroContextRow {
  announcementId: string;
  seniorId: string;
  title: string;
  description: string;
  whenText: string;
  categoryName: string;
  seniorFirstName: string;
  addressForm: string | null;
}

const introColumns = {
  announcementId: announcements.id,
  seniorId: announcements.seniorId,
  title: announcements.title,
  description: announcements.description,
  whenText: announcements.whenText,
  categoryName: helpCategories.namePl,
  seniorFirstName: profiles.firstName,
  addressForm: profiles.addressForm,
};

/** Context for a connection where `helperId` is the helper. */
export async function introContextByConnection(connectionId: string, helperId: string) {
  const [row] = await db
    .select(introColumns)
    .from(connections)
    .innerJoin(announcements, eq(announcements.id, connections.announcementId))
    .innerJoin(helpCategories, eq(helpCategories.id, announcements.categoryId))
    .innerJoin(profiles, eq(profiles.id, announcements.seniorId))
    .where(and(eq(connections.id, connectionId), eq(connections.helperId, helperId)));
  return (row as IntroContextRow | undefined) ?? null;
}

/** Context for an open announcement (before „Chętnie pomogę” creates the connection). */
export async function introContextByAnnouncement(announcementId: string) {
  const [row] = await db
    .select(introColumns)
    .from(announcements)
    .innerJoin(helpCategories, eq(helpCategories.id, announcements.categoryId))
    .innerJoin(profiles, eq(profiles.id, announcements.seniorId))
    .where(and(eq(announcements.id, announcementId), eq(announcements.status, "open")));
  return (row as IntroContextRow | undefined) ?? null;
}
