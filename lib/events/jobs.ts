/**
 * Event jobs (owner: Events & history), PROJECT.md §10. Registered in worker/jobs.ts by
 * Foundation. No lib/auth imports here.
 */
import { notifiedKeys } from "@/lib/history/queries";
import { notifyMany } from "@/lib/notifications/service";

import * as q from "./queries";
import { promoteWaitlist } from "./service";

/** The day before an event (start within 24 h) → 'event_reminder' to everyone going, once. */
export async function eventReminders(): Promise<void> {
  const now = new Date();
  const rows = await q.goingToEventsStarting(now, new Date(now.getTime() + 24 * 3_600_000));
  const sent = await notifiedKeys("event_reminder", "eventId", [
    ...new Set(rows.map((r) => r.eventId)),
  ]);
  await notifyMany(
    rows
      .filter((r) => !sent.has(`${r.userId}:${r.eventId}`))
      .map((r) => ({
        userId: r.userId,
        kind: "event_reminder" as const,
        params: {
          eventId: r.eventId,
          title: r.title,
          startsAt: new Date(r.startsAt).toISOString(),
          placeName: r.placeName,
        },
      })),
  );
}

/**
 * A free seat and someone waiting (e.g. capacity raised, or a cancel the route couldn't promote)
 * → first on the waitlist goes to 'going' + 'event_waitlist_promoted'. Cancel already promotes
 * on the spot; this is the safety net.
 */
export async function waitlistPromotion(): Promise<void> {
  for (const e of await q.eventsWithFreeSeatAndWaitlist(new Date())) {
    await promoteWaitlist(e.id);
  }
}
