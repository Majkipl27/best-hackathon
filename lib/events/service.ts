import "server-only";

import type { z } from "zod";

import { db } from "@/db";
import type { events as contracts } from "@/lib/contracts";
import { conflict, notFound } from "@/lib/http";
import { cancelAnnouncement, createAnnouncement } from "@/lib/matching/service";
import { notify } from "@/lib/notifications/service";
import type { EventItem, EventProposal } from "@/lib/types";

import * as q from "./queries";

/**
 * Events (PROJECT.md §5.6, §10): list, details, sign-up with capacity + waitlist, companion
 * announcements, waitlist promotion. Events are public; sign-ups are one per user per event.
 *
 * For Matching (event invitations): `getEventItems(ids, viewerId)` and `eventsNeedingHelpers()`.
 */

type SignupInput = z.output<typeof contracts.eventSignupBody>;

function toEventItem(row: q.EventRow, signup?: q.SignupRow): EventItem {
  return {
    id: row.id,
    orgId: row.orgId,
    orgName: row.orgName,
    title: row.title,
    description: row.description,
    placeName: row.placeName,
    address: row.address,
    startsAt: new Date(row.startsAt).toISOString(),
    endsAt: new Date(row.endsAt).toISOString(),
    capacity: row.capacity,
    spotsLeft: row.capacity == null ? null : Math.max(0, row.capacity - row.goingCount),
    category: row.category,
    accessibility: row.accessibility ?? {},
    isFree: row.isFree,
    seniorsTeach: row.seniorsTeach,
    volunteersNeeded: row.volunteersNeeded,
    mySignup:
      signup && signup.status !== "cancelled"
        ? { role: signup.role, status: signup.status, needsCompanion: signup.needsCompanion }
        : null,
  };
}

async function withMySignups(rows: q.EventRow[], viewerId?: string): Promise<EventItem[]> {
  const signups = viewerId
    ? await q.signupsOf(
        viewerId,
        rows.map((r) => r.id),
      )
    : [];
  return rows.map((r) =>
    toEventItem(
      r,
      signups.find((s) => s.eventId === r.id),
    ),
  );
}

// ---- read ----

export async function listEventItems(
  viewerId: string,
  filter: z.output<typeof contracts.eventsQuery>,
): Promise<EventItem[]> {
  const from = filter.from ? new Date(filter.from) : new Date();
  const to = filter.to ? new Date(filter.to) : undefined;
  return withMySignups(await q.listEvents(from, to), viewerId);
}

export async function getEventItem(viewerId: string, id: string): Promise<EventItem> {
  const row = await q.getEvent(id);
  if (!row) throw notFound();
  return (await withMySignups([row], viewerId))[0];
}

/** EventItems by id (order = soonest first). `mySignup` is the viewer's, null without a viewer. */
export async function getEventItems(ids: string[], viewerId?: string): Promise<EventItem[]> {
  return withMySignups(await q.getEvents(ids), viewerId);
}

export type EventNeedingHelpers = {
  event: EventItem;
  /** Venue, x = longitude, y = latitude (null if not geocoded). */
  geo: { x: number; y: number } | null;
  helpersGoing: number;
  /** Already signed up as anything (going or waitlist): don't invite them. */
  signedUpIds: string[];
  /** Helped at a past event of the same organization: „pomagałeś już w bibliotece”. */
  pastHelperIds: string[];
};

/**
 * For Matching's event invitations: upcoming events (next `days` days) that still need
 * volunteer helpers (`helpersGoing < volunteersNeeded`).
 */
export async function eventsNeedingHelpers(days = 14): Promise<EventNeedingHelpers[]> {
  const now = new Date();
  const rows = (await q.listEvents(now, new Date(now.getTime() + days * 86_400_000))).filter(
    (r) => r.startsAt > now && r.helpersGoing < r.volunteersNeeded,
  );
  const ids = rows.map((r) => r.id);
  const [signed, past] = await Promise.all([
    q.helperIdsOf(ids),
    q.pastHelpersByOrg([...new Set(rows.map((r) => r.orgId))], now),
  ]);
  return rows.map((r) => ({
    event: toEventItem(r),
    geo: r.geo ?? null,
    helpersGoing: r.helpersGoing,
    signedUpIds: signed.filter((s) => s.eventId === r.id).map((s) => s.userId),
    pastHelperIds: past.filter((p) => p.orgId === r.orgId).map((p) => p.userId),
  }));
}

// ---- sign-up ----

const whenFormat = new Intl.DateTimeFormat("pl-PL", {
  weekday: "long",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Warsaw",
});

/** „Potrzebuję kogoś do towarzystwa” → a normal announcement linked to the event (§10). */
async function createCompanionAnnouncement(userId: string, event: q.EventRow) {
  const a = await createAnnouncement(userId, {
    categorySlug: "wydarzenie",
    title: `Towarzystwo: ${event.title}`.slice(0, 120),
    description: `${event.placeName}, ${event.address}`.slice(0, 1000),
    whenText: whenFormat.format(new Date(event.startsAt)),
    mode: ["in_person"],
    urgency: "normal",
    evidence: "",
    source: "event_companion",
    eventId: event.id,
    startsAt: new Date(event.startsAt).toISOString(),
  });
  await q.updateSignup(event.id, userId, { companionAnnouncementId: a.id });
}

async function dropCompanionAnnouncement(userId: string, signup: q.SignupRow | undefined) {
  if (!signup?.companionAnnouncementId) return;
  try {
    await cancelAnnouncement(userId, signup.companionAnnouncementId);
  } catch (err) {
    console.error("[events] could not cancel companion announcement", err);
  }
  await q.updateSignup(signup.eventId, userId, { companionAnnouncementId: null });
}

/** After someone got a seat from the waitlist: tell them, and ask for their companion now. */
async function afterPromotion(eventId: string, userIds: string[]) {
  if (userIds.length === 0) return;
  const event = await q.getEvent(eventId);
  if (!event) return;
  for (const userId of userIds) {
    await notify(userId, "event_waitlist_promoted", { eventId, title: event.title });
    const s = await q.getSignup(eventId, userId);
    if (s?.needsCompanion && !s.companionAnnouncementId) {
      await createCompanionAnnouncement(userId, event).catch((err) =>
        console.error("[events] companion announcement after promotion failed", err),
      );
    }
  }
}

/** Fill free seats from the waitlist, first come first served. Returns who got a seat. */
async function promoteInTx(tx: q.Tx, eventId: string): Promise<string[]> {
  const event = await q.getEvent(eventId, tx);
  if (!event || event.capacity == null) return [];
  const promoted: string[] = [];
  let free = event.capacity - event.goingCount;
  while (free > 0) {
    const next = await q.firstWaitlisted(tx, eventId);
    if (!next) break;
    await q.updateSignup(eventId, next.userId, { status: "going" }, tx);
    promoted.push(next.userId);
    free--;
  }
  return promoted;
}

export async function promoteWaitlist(eventId: string): Promise<string[]> {
  const promoted = await db.transaction(async (tx) => {
    await q.lockEvent(tx, eventId);
    return promoteInTx(tx, eventId);
  });
  await afterPromotion(eventId, promoted);
  return promoted;
}

/**
 * „Zapisz się” (participant) or „Pomogę przy wydarzeniu” (helper). Repeating the same tap is
 * idempotent; tapping again with other options updates the sign-up. A full event → waitlist.
 */
export async function signUp(userId: string, eventId: string, body: SignupInput) {
  const event = await q.getEvent(eventId);
  if (!event) throw notFound();
  if (new Date(event.startsAt) <= new Date())
    throw conflict("Event already started", "event_started");
  const needsCompanion = body.role === "participant" && body.needsCompanion;

  const { status, promoted } = await db.transaction(async (tx) => {
    await q.lockEvent(tx, eventId);
    const current = await q.getSignup(eventId, userId, tx);
    const fresh = (await q.getEvent(eventId, tx))!;
    const wasGoingParticipant = current?.role === "participant" && current.status === "going";
    let status: "going" | "waitlist" = "going";
    if (body.role === "participant") {
      if (current?.role === "participant" && current.status !== "cancelled") {
        status = current.status; // keep the seat (or the place in the queue)
      } else if (fresh.capacity != null && fresh.goingCount >= fresh.capacity) {
        status = "waitlist";
      }
    }
    // Same role, still active → keep the original time so the waitlist order stays fair.
    const keepsQueuePlace =
      !!current && current.status !== "cancelled" && current.role === body.role;
    await q.upsertSignup(
      tx,
      {
        eventId,
        userId,
        role: body.role,
        status,
        needsCompanion,
        companionAnnouncementId: current?.companionAnnouncementId ?? null,
      },
      !keepsQueuePlace,
    );
    // Switching from a participant seat to helping frees a seat.
    const promoted =
      wasGoingParticipant && body.role === "helper" ? await promoteInTx(tx, eventId) : [];
    return { status, promoted };
  });

  const after = await q.getSignup(eventId, userId);
  if (needsCompanion && status === "going" && !after?.companionAnnouncementId) {
    await createCompanionAnnouncement(userId, event);
  } else if (!needsCompanion && after?.companionAnnouncementId) {
    await dropCompanionAnnouncement(userId, after);
  }
  await afterPromotion(eventId, promoted);
  return getEventItem(userId, eventId);
}

/** Cancel my sign-up (one tap). Frees a seat → first on the waitlist moves up. Idempotent. */
export async function cancelSignup(userId: string, eventId: string) {
  const event = await q.getEvent(eventId);
  if (!event) throw notFound();
  const signup = await q.getSignup(eventId, userId);
  if (!signup || signup.status === "cancelled") return getEventItem(userId, eventId);

  const promoted = await db.transaction(async (tx) => {
    await q.lockEvent(tx, eventId);
    await q.updateSignup(eventId, userId, { status: "cancelled" }, tx);
    const freedSeat = signup.role === "participant" && signup.status === "going";
    return freedSeat && new Date(event.startsAt) > new Date() ? promoteInTx(tx, eventId) : [];
  });
  await dropCompanionAnnouncement(userId, signup);
  await afterPromotion(eventId, promoted);
  return getEventItem(userId, eventId);
}

// ---- proposals (§5.6: „Zaproponuj wydarzenie”, „Seniorzy uczą” when canLead) ----

function toProposal(row: Awaited<ReturnType<typeof q.insertProposal>>): EventProposal {
  return {
    id: row.id,
    text: row.text,
    category: row.category,
    canLead: row.canLead,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function proposeEvent(
  userId: string,
  body: z.output<typeof contracts.eventProposalBody>,
): Promise<EventProposal> {
  return toProposal(
    await q.insertProposal({
      seniorId: userId,
      text: body.text,
      category: body.category || null,
      canLead: body.canLead,
    }),
  );
}

export async function myProposals(userId: string): Promise<EventProposal[]> {
  return (await q.listProposalsBySenior(userId)).map(toProposal);
}
