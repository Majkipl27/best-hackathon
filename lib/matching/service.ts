import "server-only";

import type { z } from "zod";

import type { matching } from "@/lib/contracts";
import { decrypt } from "@/lib/crypto";
import { badRequest, conflict, forbidden, notFound } from "@/lib/http";
import { notify } from "@/lib/notifications/service";
import { blockedUserIds, isBlockedBetween } from "@/lib/safety/service";
import type { Announcement, Connection, Message, Suggestion } from "@/lib/types";

import { embedAnnouncement } from "./ai";
import { buildSuggestionBatch } from "./jobs";
import * as q from "./queries";
import { distanceKm, loadScoreVolunteers } from "./candidates";
import { scoreMatch } from "./scoring";

/**
 * Matching (PROJECT.md §5.3, §5.4, §9): announcements, suggestions, connections, chat.
 * Access rules (§7): volunteers see announcements without exact place or phone; connections and
 * messages only for the two participants; phone only when phone_shared.
 */

const round1 = (n: number | null) => (n == null ? null : Math.round(n * 10) / 10);

function toAnnouncement(
  row: Omit<q.AnnouncementRow, "categoryName" | "seniorGeo">,
  distance: number | null = null,
): Announcement {
  return {
    id: row.id,
    seniorId: row.seniorId,
    seniorFirstName: row.seniorFirstName,
    addressForm: row.addressForm,
    categoryId: row.categoryId,
    title: row.title,
    description: row.description,
    whenText: row.whenText,
    startsAt: row.startsAt?.toISOString() ?? null,
    district: row.district,
    distanceKm: round1(distance),
    mode: row.mode,
    urgency: row.urgency,
    source: row.source,
    eventId: row.eventId,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  };
}

// ---- announcements ----

export async function createAnnouncement(
  userId: string,
  body: z.output<typeof matching.announcementCreateBody>,
): Promise<Announcement> {
  const me = await q.getProfileBasics(userId);
  if (!me) throw notFound("Profile not found");
  // The AI may return a slug we don't know: fall back to „Inne” rather than lose the announcement.
  const categoryId =
    (await q.categoryIdBySlug(body.categorySlug)) ?? (await q.categoryIdBySlug("inne"));
  if (categoryId == null) throw badRequest("Unknown category", "unknown_category");
  const id = await q.insertAnnouncement({
    seniorId: userId,
    categoryId,
    title: body.title,
    description: body.description,
    whenText: body.whenText,
    startsAt: body.startsAt ? new Date(body.startsAt) : null,
    district: me.district,
    mode: body.mode,
    urgency: body.urgency,
    source: body.source,
    eventId: body.eventId ?? null,
  });
  const row = (await q.getAnnouncement(id))!;
  // After insert, so the text includes the category name. Null without a key: scoring skips history.
  const embedding = await embedAnnouncement(row);
  if (embedding) await q.setAnnouncementEmbedding(id, embedding);
  return toAnnouncement(row);
}

export async function myAnnouncements(userId: string): Promise<Announcement[]> {
  return (await q.listAnnouncementsBySenior(userId)).map((r) => toAnnouncement(r));
}

export async function cancelAnnouncement(userId: string, id: string): Promise<Announcement> {
  const row = await q.getAnnouncement(id);
  if (!row || row.seniorId !== userId) throw notFound();
  if (row.status === "open" || row.status === "matched") {
    await q.setAnnouncementStatus(id, "cancelled");
    for (const c of await q.liveConnectionsOf(id)) {
      await q.updateConnection(c.id, { status: "cancelled" });
      await notify(c.helperId, "connection_cancelled", {
        connectionId: c.id,
        firstName: row.seniorFirstName,
        title: row.title,
      });
    }
  }
  return toAnnouncement({ ...row, status: row.status === "done" ? "done" : "cancelled" });
}

/**
 * „Ogłoszenia w okolicy”: open announcements, same score as suggestions but no limits (pull).
 * Other categories are listed too, lower. Phone help is listed regardless of distance.
 */
export async function nearbyAnnouncements(
  userId: string,
  filter: z.output<typeof matching.announcementsNearbyQuery>,
): Promise<Announcement[]> {
  const [vol] = await loadScoreVolunteers(userId);
  if (!vol) throw notFound("Profile not found");
  const maxKm = filter.maxKm ?? vol.maxDistanceKm;
  const scorer = { ...vol, maxDistanceKm: maxKm };
  const blocked = await blockedUserIds(userId);
  const scored: { a: Announcement; score: number }[] = [];
  for (const row of await q.listOpenAnnouncements()) {
    if (row.seniorId === userId || blocked.has(row.seniorId)) continue;
    if (filter.categoryId != null && row.categoryId !== filter.categoryId) continue;
    const d = distanceKm(vol.geo, row.seniorGeo);
    const s = scoreMatch(row, scorer, d, { browse: true });
    if (!s) continue;
    scored.push({ a: toAnnouncement(row, d), score: s.score });
  }
  return scored.sort((x, y) => y.score - x.score).map((x) => x.a);
}

// ---- suggestions ----

export async function listSuggestions(userId: string): Promise<Suggestion[]> {
  // Pull fallback (§16 #7): build this volunteer's batch now, limits still apply.
  await buildSuggestionBatch({ volunteerId: userId });
  const rows = await q.listActiveSuggestions(userId);
  const me = await q.getProfileBasics(userId);
  const blocked = await blockedUserIds(userId);
  const out: Suggestion[] = [];
  for (const s of rows) {
    const a = s.announcementId ? await q.getAnnouncement(s.announcementId) : undefined;
    if (!a || blocked.has(a.seniorId)) continue;
    out.push({
      id: s.id,
      kind: "announcement",
      announcement: toAnnouncement(a, distanceKm(me?.geo ?? null, a.seniorGeo)),
      reasonText: s.text,
      reasons: s.reasons,
      sentAt: s.sentAt.toISOString(),
    });
  }

  // Event invitations. Dynamic import: lib/events/service imports this file.
  const eventRows = await q.listActiveEventSuggestions(userId);
  if (eventRows.length > 0) {
    const { getEventItems } = await import("@/lib/events/service");
    const items = await getEventItems(
      eventRows.flatMap((r) => (r.eventId ? [r.eventId] : [])),
      userId,
    );
    for (const s of eventRows) {
      const event = items.find((e) => e.id === s.eventId);
      if (!event || event.mySignup) continue; // already signed up: nothing to invite to
      out.push({
        id: s.id,
        kind: "event",
        event,
        reasonText: s.text,
        reasons: s.reasons,
        sentAt: s.sentAt.toISOString(),
      });
    }
    out.sort((x, y) => y.sentAt.localeCompare(x.sentAt));
  }

  await q.markSuggestionsSeen(out.map((s) => s.id));
  return out;
}

export async function dismissSuggestion(userId: string, id: string) {
  const rows = await q.setSuggestionActed(userId, { id }, "dismissed");
  if (rows.length === 0) throw notFound();
  return { ok: true as const };
}

// ---- connections ----

async function toConnections(userId: string, rows: q.ConnectionRow[]): Promise<Connection[]> {
  const confs = await q.confirmationsOf(rows.map((r) => r.id));
  return rows.map((r) => {
    const mine = confs.find((c) => c.connectionId === r.id && c.userId === userId);
    const other = confs.find((c) => c.connectionId === r.id && c.userId !== userId);
    const iAmHelper = r.helperId === userId;
    const otherPhoneEnc = iAmHelper ? r.seniorPhoneEnc : r.helperPhoneEnc;
    // Each side shares only its own number (decision #30): show theirs only if *they* shared.
    const otherShared = iAmHelper ? r.seniorPhoneShared : r.helperPhoneShared;
    const myPhoneShared = iAmHelper ? r.helperPhoneShared : r.seniorPhoneShared;
    let phone: string | null = null;
    if (otherShared && otherPhoneEnc) {
      try {
        phone = decrypt(otherPhoneEnc);
      } catch {
        phone = null;
      }
    }
    return {
      id: r.id,
      announcementId: r.announcementId,
      helperId: r.helperId,
      seniorId: r.seniorId,
      helperFirstName: r.helperFirstName,
      seniorFirstName: r.seniorFirstName,
      seniorAddressForm: r.seniorAddressForm,
      status: r.status,
      scheduledFor: r.scheduledFor ? new Date(r.scheduledFor).toISOString() : null,
      phone,
      myPhoneShared,
      intro: r.intro,
      myConfirmation: mine?.outcome ?? null,
      otherConfirmation: other?.outcome ?? null,
      thanks:
        r.thanksMessage != null && r.thanksAt
          ? { message: r.thanksMessage, createdAt: new Date(r.thanksAt).toISOString() }
          : null,
      createdAt: new Date(r.createdAt).toISOString(),
    };
  });
}

/** The connection if the user is one of its two participants, else 404 (don't reveal it exists). */
async function participantConnection(userId: string, id: string) {
  const row = await q.getConnection(id);
  if (!row || (row.helperId !== userId && row.seniorId !== userId)) throw notFound();
  return row;
}

export async function getConnection(userId: string, id: string): Promise<Connection> {
  const row = await participantConnection(userId, id);
  return (await toConnections(userId, [row]))[0];
}

export async function listConnections(userId: string): Promise<Connection[]> {
  const blocked = await blockedUserIds(userId);
  const rows = (await q.listConnectionsForUser(userId)).filter(
    (r) => !blocked.has(r.helperId === userId ? r.seniorId : r.helperId),
  );
  return toConnections(userId, rows);
}

/** „Chętnie pomogę”: the caller offers help on an open announcement. */
export async function offerHelp(
  userId: string,
  body: z.output<typeof matching.connectionCreateBody>,
): Promise<Connection> {
  const a = await q.getAnnouncement(body.announcementId);
  if (!a || a.seniorId === userId) throw notFound();
  if (await isBlockedBetween(userId, a.seniorId)) throw notFound();
  if (a.status !== "open") throw conflict("Announcement is no longer open", "not_open");

  const intro = body.intro || null;
  const existing = await q.findConnection(a.id, userId);
  let id: string;
  if (existing) {
    if (existing.status === "offered" || existing.status === "accepted") {
      return getConnection(userId, existing.id); // idempotent double tap
    }
    if (existing.status !== "cancelled") throw conflict("Already answered", "already_answered");
    await q.reofferConnection(existing.id, body.intro);
    id = existing.id;
  } else {
    id = await q.insertConnection({
      announcementId: a.id,
      helperId: userId,
      seniorId: a.seniorId,
      intro,
    });
  }
  if (intro) await q.insertMessage({ connectionId: id, senderId: userId, body: intro });
  await q.setSuggestionActed(userId, { announcementId: a.id }, "accepted");

  const conn = await getConnection(userId, id);
  await notify(a.seniorId, "connection_offered", {
    connectionId: id,
    firstName: conn.helperFirstName,
    title: a.title,
  });
  return conn;
}

type Action = "accept" | "decline" | "cancel" | "share-phone";

export async function connectionAction(
  userId: string,
  id: string,
  action: Action,
  body: z.output<typeof matching.connectionActionBody>,
): Promise<Connection> {
  const c = await participantConnection(userId, id);
  const isSenior = c.seniorId === userId;
  const otherId = isSenior ? c.helperId : c.seniorId;
  const myName = isSenior ? c.seniorFirstName : c.helperFirstName;
  const a = await q.getAnnouncement(c.announcementId);
  const params = { connectionId: id, firstName: myName, title: a?.title ?? "" };

  switch (action) {
    case "accept": {
      if (!isSenior) throw forbidden("Only the senior accepts");
      if (c.status === "accepted") break;
      if (c.status !== "offered") throw conflict("Offer is no longer open", "not_offered");
      if (await isBlockedBetween(userId, otherId)) throw notFound();
      await q.updateConnection(id, {
        status: "accepted",
        scheduledFor: body.scheduledFor ? new Date(body.scheduledFor) : null,
      });
      await q.setAnnouncementStatus(c.announcementId, "matched");
      await notify(otherId, "connection_accepted", params);
      // One helper per announcement: the other offers are kindly closed.
      for (const other of await q.liveConnectionsOf(c.announcementId, id)) {
        await q.updateConnection(other.id, { status: "declined" });
        await notify(other.helperId, "connection_declined", { ...params, connectionId: other.id });
      }
      break;
    }
    case "decline": {
      if (!isSenior) throw forbidden("Only the senior declines");
      if (c.status === "declined") break;
      if (c.status !== "offered") throw conflict("Offer is no longer open", "not_offered");
      await q.updateConnection(id, { status: "declined" });
      await notify(otherId, "connection_declined", params);
      break;
    }
    case "cancel": {
      if (c.status === "cancelled") break;
      if (c.status !== "offered" && c.status !== "accepted") {
        throw conflict("Can't cancel now", "not_cancellable");
      }
      await q.updateConnection(id, { status: "cancelled" });
      // Back to „Szukamy pomocnika” (§5.4).
      if (c.status === "accepted" && a?.status === "matched") {
        await q.setAnnouncementStatus(c.announcementId, "open");
      }
      await notify(otherId, "connection_cancelled", params);
      break;
    }
    case "share-phone": {
      if (c.status !== "accepted" && c.status !== "done") {
        throw conflict("Phone is shared only after both accept", "not_accepted");
      }
      // Shares only the caller's own number (decision #30).
      const mine = c.helperId === userId ? "helperPhoneShared" : "seniorPhoneShared";
      if (!c[mine]) await q.updateConnection(id, { [mine]: true });
      break;
    }
  }
  return getConnection(userId, id);
}

// ---- messages ----

/** Chat opens when the senior accepts (§5.4); the intro is stored as the first message. */
const CHAT_STATUSES = new Set(["accepted", "done", "problem"]);

function toMessage(m: Awaited<ReturnType<typeof q.listMessages>>[number]): Message {
  return {
    id: m.id,
    connectionId: m.connectionId,
    senderId: m.senderId,
    body: m.body,
    createdAt: m.createdAt.toISOString(),
  };
}

export async function listMessages(userId: string, connectionId: string, after?: string) {
  await participantConnection(userId, connectionId);
  return (await q.listMessages(connectionId, after ? new Date(after) : undefined)).map(toMessage);
}

export async function sendMessage(
  userId: string,
  body: z.output<typeof matching.messageCreateBody>,
): Promise<Message> {
  const c = await participantConnection(userId, body.connectionId);
  if (!CHAT_STATUSES.has(c.status)) throw conflict("Chat is closed", "chat_closed");
  const otherId = c.helperId === userId ? c.seniorId : c.helperId;
  if (await isBlockedBetween(userId, otherId)) throw notFound();
  const prev = await q.lastMessage(c.id);
  const m = await q.insertMessage({ connectionId: c.id, senderId: userId, body: body.body });
  // One notification per burst, not per message: only when the other side spoke last (or nobody).
  if (!prev || prev.senderId !== userId) {
    await notify(otherId, "message_new", {
      connectionId: c.id,
      firstName: c.helperId === userId ? c.helperFirstName : c.seniorFirstName,
    });
  }
  return toMessage(m);
}
