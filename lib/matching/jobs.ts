import "server-only";

import type { EventNeedingHelpers } from "@/lib/events/service";
import { notifyMany } from "@/lib/notifications/service";
import { blockedUserIds } from "@/lib/safety/service";

import { reasonSentence } from "./ai";
import { distanceKm, loadScoreVolunteers } from "./candidates";
import * as q from "./queries";
import {
  EVENT_CATEGORY_SLUG,
  scoreEventMatch,
  scoreMatch,
  templateEventText,
  templateReasonText,
} from "./scoring";

/**
 * Matching worker job (PROJECT.md §9 suggestion policy). Registered in worker/jobs.ts.
 * Runs under `pnpm worker` (plain tsx, no Next): never import `@/lib/auth` here.
 *
 * - Batches, not one alert per announcement.
 * - Per volunteer: daily = max 1 per 24 h, few_weekly = max 3 per 7 days, urgent_only = urgent only;
 *   urgent announcements may add 1 extra per 24 h if the volunteer accepts urgent ones.
 *   Announcements and event invitations share these limits.
 * - Each announcement / event goes to at most 3 volunteers per round (ROUND_HOURS); no response →
 *   the next best 3 in a later round.
 * - Never the same one twice to the same volunteer (dismissing counts); never to someone who
 *   already answered or signed up, never across a block.
 * - Event invitations (§9): volunteers who helped at the same organization, want event help
 *   (category „wydarzenie”) or helped with something similar (embedding), and are free then.
 */

export const PER_ITEM_PER_ROUND = 3;
export const ROUND_HOURS = 6;
/** Below this a match is too weak to push (it still shows in „Ogłoszenia w okolicy”). */
export const MIN_SCORE = 0.35;

const HOUR = 3600_000;

type Limit = { max: number; windowMs: number };
const LIMITS: Record<"daily" | "few_weekly" | "urgent_only", Limit> = {
  daily: { max: 1, windowMs: 24 * HOUR },
  few_weekly: { max: 3, windowMs: 7 * 24 * HOUR },
  urgent_only: { max: 0, windowMs: 24 * HOUR },
};

export type BuildOptions = {
  /** Pull mode (§16 #7): build only for this volunteer, e.g. when they open the app. */
  volunteerId?: string;
  now?: Date;
};

/** Every 15 min: build suggestion batches within each volunteer's limits. */
export async function buildSuggestions(): Promise<void> {
  const n = await buildSuggestionBatch();
  if (n > 0) console.log(`[matching] ${n} new suggestion(s)`);
}

type Vol = Awaited<ReturnType<typeof loadScoreVolunteers>>[number];
type Ann = Awaited<ReturnType<typeof q.listOpenAnnouncements>>[number];
type Candidate = {
  vol: Vol;
  score: number;
  reasons: string[];
} & ({ kind: "announcement"; ann: Ann } | { kind: "event"; ev: EventNeedingHelpers });

const itemKey = (c: Candidate) =>
  c.kind === "announcement" ? `a:${c.ann.id}` : `e:${c.ev.event.id}`;

async function loadEventsNeedingHelpers(): Promise<EventNeedingHelpers[]> {
  // Dynamic: lib/events/service imports lib/matching/service, which imports this file.
  const { eventsNeedingHelpers } = await import("@/lib/events/service");
  return eventsNeedingHelpers();
}

/** One batch; returns how many suggestions were created. */
export async function buildSuggestionBatch(opts: BuildOptions = {}): Promise<number> {
  const now = opts.now ?? new Date();
  const vols = (await loadScoreVolunteers(opts.volunteerId)).filter((v) => v.canHelp);
  if (vols.length === 0) return 0;
  const [open, evs] = await Promise.all([q.listOpenAnnouncements(), loadEventsNeedingHelpers()]);
  if (open.length === 0 && evs.length === 0) return 0;

  const recent = await q.suggestionsSince(new Date(now.getTime() - 7 * 24 * HOUR));
  const suggested = new Set<string>();
  for (const p of await q.suggestedPairs()) {
    if (p.announcementId) suggested.add(`${p.volunteerId}:a:${p.announcementId}`);
    if (p.eventId) suggested.add(`${p.volunteerId}:e:${p.eventId}`);
  }
  const conns = await q.connectionPairs();
  const answered = new Set(conns.map((c) => `${c.helperId}:a:${c.announcementId}`));
  // Someone already responded: don't push it to more people.
  const taken = new Set(
    conns
      .filter((c) => c.status === "offered" || c.status === "accepted")
      .map((c) => c.announcementId),
  );

  const roundStart = now.getTime() - ROUND_HOURS * HOUR;
  const roundCount = new Map<string, number>();
  for (const s of recent) {
    if (s.sentAt.getTime() < roundStart) continue;
    const key = s.announcementId ? `a:${s.announcementId}` : s.eventId ? `e:${s.eventId}` : null;
    if (key) roundCount.set(key, (roundCount.get(key) ?? 0) + 1);
  }

  // Remaining quota per volunteer.
  const quota = new Map<string, { regular: number; urgent: number }>();
  for (const v of vols) {
    const limit = LIMITS[v.suggestFrequency];
    const mine = recent.filter((s) => s.volunteerId === v.id);
    const used = mine.filter((s) => s.sentAt.getTime() >= now.getTime() - limit.windowMs).length;
    const urgentToday = mine.filter(
      (s) => s.urgent && s.sentAt.getTime() >= now.getTime() - 24 * HOUR,
    ).length;
    const takesUrgent = v.acceptsUrgent || v.suggestFrequency === "urgent_only";
    quota.set(v.id, {
      regular: Math.max(0, limit.max - used),
      urgent: takesUrgent && urgentToday === 0 ? 1 : 0,
    });
  }

  // Event inputs: venue embeddings and each volunteer's history embeddings.
  const eventEmb = new Map(
    (await q.eventEmbeddings(evs.map((e) => e.event.id))).map((r) => [r.id, r.embedding]),
  );
  const pastEventEmb = evs.length
    ? await q.pastHelperEventEmbeddings(
        vols.map((v) => v.id),
        now,
      )
    : [];
  const eventCategoryId = evs.length ? await q.categoryIdBySlug(EVENT_CATEGORY_SLUG) : undefined;

  // Score every eligible pair.
  const candidates: Candidate[] = [];
  const full = (key: string) => (roundCount.get(key) ?? 0) >= PER_ITEM_PER_ROUND;
  for (const v of vols) {
    const left = quota.get(v.id)!;
    if (left.regular === 0 && left.urgent === 0) continue;
    const blocked = await blockedUserIds(v.id);

    for (const a of open) {
      if (a.seniorId === v.id || blocked.has(a.seniorId) || taken.has(a.id)) continue;
      const key = `a:${a.id}`;
      if (full(key) || suggested.has(`${v.id}:${key}`) || answered.has(`${v.id}:${key}`)) continue;
      const s = scoreMatch(a, v, distanceKm(v.geo, a.seniorGeo));
      if (s && s.score >= MIN_SCORE) {
        candidates.push({
          kind: "announcement",
          vol: v,
          ann: a,
          score: s.score,
          reasons: s.reasons,
        });
      }
    }

    if (left.regular === 0) continue; // urgent extra is for announcements only
    const history = [
      ...v.history.flatMap((h) => (h.embedding ? [h.embedding] : [])),
      ...pastEventEmb
        .filter((p) => p.helperId === v.id)
        .flatMap((p) => (p.embedding ? [p.embedding] : [])),
    ];
    for (const e of evs) {
      const key = `e:${e.event.id}`;
      if (e.signedUpIds.includes(v.id) || full(key) || suggested.has(`${v.id}:${key}`)) continue;
      const s = scoreEventMatch(
        {
          id: e.event.id,
          orgName: e.event.orgName,
          startsAt: new Date(e.event.startsAt),
          helpersMissing: e.event.volunteersNeeded - e.helpersGoing,
          pastHelperIds: e.pastHelperIds,
          embedding: eventEmb.get(e.event.id) ?? null,
        },
        v,
        distanceKm(v.geo, e.geo),
        {
          history,
          wantsEvents: eventCategoryId != null && v.categoryIds.includes(eventCategoryId),
        },
      );
      if (s && s.score >= MIN_SCORE) {
        candidates.push({ kind: "event", vol: v, ev: e, score: s.score, reasons: s.reasons });
      }
    }
  }

  // Greedy: best pairs first, within per-volunteer quota and per-item round cap.
  candidates.sort((x, y) => y.score - x.score);
  const picked: Candidate[] = [];
  for (const c of candidates) {
    const left = quota.get(c.vol.id)!;
    const key = itemKey(c);
    if (full(key)) continue;
    if (left.regular > 0) left.regular--;
    else if (c.kind === "announcement" && c.ann.urgency === "urgent" && left.urgent > 0) {
      left.urgent--;
    } else continue;
    roundCount.set(key, (roundCount.get(key) ?? 0) + 1);
    picked.push(c);
  }
  if (picked.length === 0) return 0;

  const rows = await Promise.all(
    picked.map(async (c) => {
      const base = { volunteerId: c.vol.id, score: c.score, reasons: c.reasons, sentAt: now };
      if (c.kind === "event") {
        const e = c.ev.event;
        return {
          ...base,
          kind: "event" as const,
          eventId: e.id,
          text: templateEventText(e.title, e.orgName, new Date(e.startsAt), c.reasons),
        };
      }
      const text =
        (await reasonSentence({
          volunteerFirstName: c.vol.firstName,
          seniorFirstName: c.ann.seniorFirstName,
          addressForm: c.ann.addressForm,
          title: c.ann.title,
          reasons: c.reasons,
        }).catch(() => null)) ?? templateReasonText(c.ann.seniorFirstName, c.ann.title, c.reasons);
      return { ...base, kind: "announcement" as const, announcementId: c.ann.id, text };
    }),
  );
  const inserted = await q.insertSuggestions(rows);

  // Push mode only: someone who just opened the app doesn't need a notification.
  if (!opts.volunteerId) {
    await notifyMany(
      inserted.flatMap((s): Parameters<typeof notifyMany>[0] => {
        const c = picked.find(
          (p) =>
            p.vol.id === s.volunteerId &&
            (p.kind === "announcement"
              ? p.ann.id === s.announcementId
              : p.ev.event.id === s.eventId),
        );
        if (!c) return [];
        if (c.kind === "event") {
          return [
            {
              userId: s.volunteerId,
              kind: "event_invitation" as const,
              params: { suggestionId: s.id, eventId: c.ev.event.id, title: c.ev.event.title },
            },
          ];
        }
        return [
          {
            userId: s.volunteerId,
            kind: "suggestion_new" as const,
            params: { suggestionId: s.id, firstName: c.ann.seniorFirstName, title: c.ann.title },
          },
        ];
      }),
    );
  }
  return inserted.length;
}
