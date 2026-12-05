/**
 * Connection follow-up jobs (owner: Events & history), PROJECT.md §10. Registered in
 * worker/jobs.ts by Foundation. Each notification is sent once: the notifications table itself
 * is the "already sent" log (kind + params.connectionId + user). No lib/auth imports here.
 */
import { notifyMany, type NotificationParams } from "@/lib/notifications/service";
import type { NotificationKind } from "@/lib/types";

import * as q from "./queries";

const HOUR = 3_600_000;

type Row = Awaited<ReturnType<typeof q.acceptedScheduledBetween>>[number];
type Item = { userId: string; kind: NotificationKind; params: NotificationParams };

/** Both people of each connection, with the other person's first name. */
function bothSides(rows: Row[]) {
  return rows.flatMap((r) => [
    { row: r, userId: r.helperId, otherFirstName: r.seniorFirstName },
    { row: r, userId: r.seniorId, otherFirstName: r.helperFirstName },
  ]);
}

async function sendOnce(kind: NotificationKind, items: Item[]) {
  const sent = await q.notifiedKeys(kind, "connectionId", [
    ...new Set(items.map((i) => String(i.params.connectionId))),
  ]);
  const fresh = items.filter((i) => !sent.has(`${i.userId}:${i.params.connectionId}`));
  await notifyMany(fresh);
  return fresh.length;
}

/** 2 h before a scheduled help → 'meeting_reminder' to both people (with the meeting tips). */
export async function meetingReminders(): Promise<void> {
  const now = new Date();
  const rows = await q.acceptedScheduledBetween(now, new Date(now.getTime() + 2 * HOUR));
  await sendOnce(
    "meeting_reminder",
    bothSides(rows).map(({ row, userId, otherFirstName }) => ({
      userId,
      kind: "meeting_reminder",
      params: {
        connectionId: row.id,
        firstName: otherFirstName,
        title: row.title,
        scheduledFor: row.scheduledFor!.toISOString(),
      },
    })),
  );
}

/** 1 h after scheduled_for → 'confirm_prompt' („Spotkaliście się?”) to whoever hasn't answered. */
export async function confirmPrompts(): Promise<void> {
  const now = new Date();
  const rows = await q.acceptedScheduledBetween(
    new Date(now.getTime() - 14 * 24 * HOUR),
    new Date(now.getTime() - HOUR),
  );
  const answered = await q.confirmedPairs(rows.map((r) => r.id));
  await sendOnce(
    "confirm_prompt",
    bothSides(rows)
      .filter(({ row, userId }) => !answered.has(`${userId}:${row.id}`))
      .map(({ row, userId, otherFirstName }) => ({
        userId,
        kind: "confirm_prompt",
        params: { connectionId: row.id, firstName: otherFirstName, title: row.title },
      })),
  );
}

/** One gentle „Dziękuję” reminder to the senior 24 h after both confirmed, nothing more. */
export async function thanksReminders(): Promise<void> {
  const rows = await q.doneWithoutThanks(new Date(Date.now() - 24 * HOUR));
  await sendOnce(
    "thanks_reminder",
    rows.map((r) => ({
      userId: r.seniorId,
      kind: "thanks_reminder",
      params: { connectionId: r.id, firstName: r.helperFirstName, title: r.title },
    })),
  );
}
