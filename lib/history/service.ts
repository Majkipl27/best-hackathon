import "server-only";

import type { z } from "zod";

import type { events as contracts } from "@/lib/contracts";
import { conflict, forbidden, notFound } from "@/lib/http";
import { getConnection } from "@/lib/matching/service";
import { notify } from "@/lib/notifications/service";
import type { Connection, History, HistoryEntry } from "@/lib/types";

import * as q from "./queries";

/**
 * After the help (PROJECT.md §5.5, §10): both people confirm, the senior can say „Dziękuję”,
 * and confirmed help goes into the volunteer's history. No points, no ranking.
 */

const iso = (d: Date | string | null | undefined) => (d ? new Date(d).toISOString() : null);

async function participantConnection(userId: string, id: string) {
  const c = await q.getConnectionBasics(id);
  // 404, not 403: don't reveal that someone else's connection exists.
  if (!c || (c.helperId !== userId && c.seniorId !== userId)) throw notFound();
  return c;
}

/**
 * „Spotkaliście się?” → ok | problem (+ note; the helper also picks the time spent).
 * One `problem` → connection 'problem'. Both `ok` → connection 'done' and announcement 'done'
 * (Matching's history_score counts 'done'). Answers can be changed until both said `ok`.
 */
export async function confirm(
  userId: string,
  connectionId: string,
  body: z.output<typeof contracts.confirmBody>,
): Promise<Connection> {
  const c = await participantConnection(userId, connectionId);
  if (c.status === "done") {
    const mine = (await q.confirmationsOf(connectionId)).find((x) => x.userId === userId);
    if (mine?.outcome === body.outcome) return getConnection(userId, connectionId);
    throw conflict("Both already confirmed", "already_done");
  }
  if (c.status !== "accepted" && c.status !== "problem") {
    throw conflict("Only an accepted help can be confirmed", "not_accepted");
  }

  const isHelper = c.helperId === userId;
  await q.upsertConfirmation({
    connectionId,
    userId,
    outcome: body.outcome,
    note: body.note || null,
    durationMinutes: isHelper ? (body.durationMinutes ?? null) : null,
  });

  const all = await q.confirmationsOf(connectionId);
  const next = all.some((x) => x.outcome === "problem")
    ? "problem"
    : all.length === 2 && all.every((x) => x.outcome === "ok")
      ? "done"
      : "accepted";
  if (next !== c.status) await q.setOutcome(connectionId, c.announcementId, next);
  return getConnection(userId, connectionId);
}

/** „Dziękuję” from the senior, once per connection, after both confirmed `ok`. Repeat = no-op. */
export async function sendThanks(
  userId: string,
  connectionId: string,
  body: z.output<typeof contracts.thanksBody>,
): Promise<Connection> {
  const c = await participantConnection(userId, connectionId);
  if (c.seniorId !== userId) throw forbidden("Only the senior sends „Dziękuję”");
  if (c.status !== "done") throw conflict("Confirm the help first", "not_confirmed");
  const created = await q.insertThanks({
    connectionId,
    fromId: c.seniorId,
    toId: c.helperId,
    message: body.message ?? "",
  });
  if (created) {
    await notify(c.helperId, "thanks_received", {
      connectionId,
      firstName: await q.firstName(c.seniorId),
    });
  }
  return getConnection(userId, connectionId);
}

/**
 * Volunteer history: helps confirmed by both + event helping after the event ended.
 * The thank-you texts are private: only the volunteer sees them.
 */
export async function getHistory(viewerId: string, userId: string): Promise<History> {
  const now = new Date();
  const [helps, helped] = await Promise.all([
    q.confirmedHelps(userId),
    q.eventsHelped(userId, now),
  ]);
  const self = viewerId === userId;
  const entries: HistoryEntry[] = [
    ...helps.map((h) => ({
      kind: "help" as const,
      date: iso(h.scheduledFor ?? h.confirmedAt ?? h.createdAt)!,
      categoryId: h.categoryId,
      title: h.title,
      durationMinutes: h.durationMinutes,
      thanks: self ? (h.thanks ?? null) : null,
    })),
    ...helped.map((e) => ({
      kind: "event_helper" as const,
      date: iso(e.startsAt)!,
      categoryId: null,
      title: e.title,
      durationMinutes: Math.round(
        (new Date(e.endsAt).getTime() - new Date(e.startsAt).getTime()) / 60_000,
      ),
      thanks: null,
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  return {
    totals: {
      helps: helps.length,
      minutes: entries.reduce((sum, e) => sum + (e.durationMinutes ?? 0), 0),
      eventsHelped: helped.length,
    },
    entries,
  };
}
