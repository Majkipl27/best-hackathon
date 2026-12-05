import "server-only";

import { and, desc, eq, inArray, isNull, lte, sql } from "drizzle-orm";

import { db } from "@/db";
import {
  announcements,
  confirmations,
  connections,
  eventSignups,
  events,
  notifications,
  profiles,
  thanks,
} from "@/db/schema";
import type { NotificationKind } from "@/lib/types";

/** History DB access (PROJECT.md §20). Only lib/history/service.ts and jobs.ts import this. */

export async function getConnectionBasics(id: string) {
  const [row] = await db
    .select({
      id: connections.id,
      announcementId: connections.announcementId,
      helperId: connections.helperId,
      seniorId: connections.seniorId,
      status: connections.status,
      scheduledFor: connections.scheduledFor,
    })
    .from(connections)
    .where(eq(connections.id, id));
  return row;
}

export async function upsertConfirmation(values: typeof confirmations.$inferInsert) {
  await db
    .insert(confirmations)
    .values(values)
    .onConflictDoUpdate({
      target: [confirmations.connectionId, confirmations.userId],
      set: {
        outcome: values.outcome,
        note: values.note ?? null,
        durationMinutes: values.durationMinutes ?? null,
        createdAt: new Date(),
      },
    });
}

export async function confirmationsOf(connectionId: string) {
  return db.select().from(confirmations).where(eq(confirmations.connectionId, connectionId));
}

/**
 * Outcome of the confirmations: connection 'accepted' | 'done' | 'problem'; 'done' also closes
 * its announcement. Writes Matching's tables in one place on purpose: §10 makes the after-help
 * outcome ours.
 */
export async function setOutcome(
  connectionId: string,
  announcementId: string,
  outcome: "accepted" | "done" | "problem",
) {
  await db.transaction(async (tx) => {
    await tx.update(connections).set({ status: outcome }).where(eq(connections.id, connectionId));
    if (outcome === "done") {
      await tx
        .update(announcements)
        .set({ status: "done" })
        .where(eq(announcements.id, announcementId));
    }
  });
}

export async function insertThanks(values: typeof thanks.$inferInsert) {
  const rows = await db
    .insert(thanks)
    .values(values)
    .onConflictDoNothing({ target: thanks.connectionId })
    .returning({ id: thanks.id });
  return rows.length > 0;
}

export async function firstName(userId: string) {
  const [row] = await db
    .select({ firstName: profiles.firstName })
    .from(profiles)
    .where(eq(profiles.id, userId));
  return row?.firstName ?? "";
}

// ---- history ----

const helperConf = sql`hc`;

/** Helps confirmed `ok` by both sides (connection status 'done'), newest first. */
export async function confirmedHelps(helperId: string) {
  return db
    .select({
      connectionId: connections.id,
      scheduledFor: connections.scheduledFor,
      createdAt: connections.createdAt,
      categoryId: announcements.categoryId,
      title: announcements.title,
      durationMinutes: sql<number | null>`${helperConf}.duration_minutes`,
      confirmedAt: sql<Date | null>`${helperConf}.created_at`,
      thanks: thanks.message,
    })
    .from(connections)
    .innerJoin(announcements, eq(announcements.id, connections.announcementId))
    .leftJoin(
      sql`confirmations as ${helperConf}`,
      sql`${helperConf}.connection_id = ${connections.id} and ${helperConf}.user_id = ${connections.helperId}`,
    )
    .leftJoin(thanks, eq(thanks.connectionId, connections.id))
    .where(and(eq(connections.helperId, helperId), eq(connections.status, "done")))
    .orderBy(desc(sql`coalesce(${connections.scheduledFor}, ${connections.createdAt})`));
}

/** Events where the user helped (role helper, going) that have ended. */
export async function eventsHelped(userId: string, now: Date) {
  return db
    .select({
      eventId: events.id,
      title: events.title,
      startsAt: events.startsAt,
      endsAt: events.endsAt,
    })
    .from(eventSignups)
    .innerJoin(events, eq(events.id, eventSignups.eventId))
    .where(
      and(
        eq(eventSignups.userId, userId),
        eq(eventSignups.role, "helper"),
        eq(eventSignups.status, "going"),
        lte(events.endsAt, now),
      ),
    );
}

// ---- jobs ----

/** `${userId}:${value}` for every notification of `kind` whose params[key] is in `values`. */
export async function notifiedKeys(kind: NotificationKind, key: string, values: string[]) {
  if (values.length === 0) return new Set<string>();
  const rows = await db
    .select({ userId: notifications.userId, value: sql<string>`${notifications.payload}->>${key}` })
    .from(notifications)
    .where(
      and(
        eq(notifications.kind, kind),
        inArray(sql<string>`${notifications.payload}->>${key}`, values),
      ),
    );
  return new Set(rows.map((r) => `${r.userId}:${r.value}`));
}

const participants = {
  id: connections.id,
  helperId: connections.helperId,
  seniorId: connections.seniorId,
  scheduledFor: connections.scheduledFor,
  title: announcements.title,
  helperFirstName: sql<string>`(select first_name from profiles where id = ${connections.helperId})`,
  seniorFirstName: sql<string>`(select first_name from profiles where id = ${connections.seniorId})`,
};

/** Accepted connections with a meeting time in [from, to]. */
export async function acceptedScheduledBetween(from: Date, to: Date) {
  return db
    .select(participants)
    .from(connections)
    .innerJoin(announcements, eq(announcements.id, connections.announcementId))
    .where(
      and(
        eq(connections.status, "accepted"),
        sql`${connections.scheduledFor} between ${from.toISOString()} and ${to.toISOString()}`,
      ),
    );
}

/** Confirmations already given for these connections. */
export async function confirmedPairs(connectionIds: string[]) {
  if (connectionIds.length === 0) return new Set<string>();
  const rows = await db
    .select({ connectionId: confirmations.connectionId, userId: confirmations.userId })
    .from(confirmations)
    .where(inArray(confirmations.connectionId, connectionIds));
  return new Set(rows.map((r) => `${r.userId}:${r.connectionId}`));
}

/** Done connections without a thank-you whose last confirmation is older than `before`. */
export async function doneWithoutThanks(before: Date) {
  return db
    .select(participants)
    .from(connections)
    .innerJoin(announcements, eq(announcements.id, connections.announcementId))
    .leftJoin(thanks, eq(thanks.connectionId, connections.id))
    .where(
      and(
        eq(connections.status, "done"),
        isNull(thanks.id),
        sql`(select max(created_at) from confirmations c where c.connection_id = ${connections.id}) <= ${before.toISOString()}`,
      ),
    );
}
