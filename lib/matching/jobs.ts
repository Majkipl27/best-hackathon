import "server-only";

import { notifyMany } from "@/lib/notifications/service";

import { reasonSentence } from "./ai";
import { distanceKm, loadScoreVolunteers } from "./candidates";
import * as q from "./queries";
import { scoreMatch, templateReasonText } from "./scoring";

/**
 * Matching worker job (PROJECT.md §9 suggestion policy). Registered in worker/jobs.ts.
 * Runs under `pnpm worker` (plain tsx, no Next): never import lib/http or anything that does.
 *
 * - Batches, not one alert per announcement.
 * - Per volunteer: daily = max 1 per 24 h, few_weekly = max 3 per 7 days, urgent_only = urgent only;
 *   urgent announcements may add 1 extra per 24 h if the volunteer accepts urgent ones.
 * - Each announcement goes to at most 3 volunteers per round (ROUND_HOURS); no response →
 *   the next best 3 in a later round.
 * - Never the same announcement twice to the same volunteer (dismissing counts); never to
 *   someone who already answered it, never across a block.
 */

export const PER_ANNOUNCEMENT_PER_ROUND = 3;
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

/** One batch; returns how many suggestions were created. */
export async function buildSuggestionBatch(opts: BuildOptions = {}): Promise<number> {
  const now = opts.now ?? new Date();
  const vols = (await loadScoreVolunteers(opts.volunteerId)).filter((v) => v.canHelp);
  if (vols.length === 0) return 0;
  const open = await q.listOpenAnnouncements();
  if (open.length === 0) return 0;

  const recent = await q.suggestionsSince(new Date(now.getTime() - 7 * 24 * HOUR));
  const suggested = new Set(
    (await q.suggestedPairs()).map((p) => `${p.volunteerId}:${p.announcementId}`),
  );
  const conns = await q.connectionPairs();
  const answered = new Set(conns.map((c) => `${c.helperId}:${c.announcementId}`));
  // Someone already responded: don't push it to more people.
  const taken = new Set(
    conns
      .filter((c) => c.status === "offered" || c.status === "accepted")
      .map((c) => c.announcementId),
  );

  const roundStart = now.getTime() - ROUND_HOURS * HOUR;
  const roundCount = new Map<string, number>();
  for (const s of recent) {
    if (s.announcementId && s.sentAt.getTime() >= roundStart) {
      roundCount.set(s.announcementId, (roundCount.get(s.announcementId) ?? 0) + 1);
    }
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

  const blockedBy = new Map<string, Set<string>>();
  for (const { a, b } of await q.allBlocks()) {
    for (const [x, y] of [
      [a, b],
      [b, a],
    ]) {
      if (!blockedBy.has(x)) blockedBy.set(x, new Set());
      blockedBy.get(x)!.add(y);
    }
  }

  // Score every eligible pair.
  type Candidate = {
    vol: (typeof vols)[number];
    ann: (typeof open)[number];
    score: number;
    reasons: string[];
  };
  const candidates: Candidate[] = [];
  for (const v of vols) {
    const left = quota.get(v.id)!;
    if (left.regular === 0 && left.urgent === 0) continue;
    const blocked = blockedBy.get(v.id) ?? new Set<string>();
    for (const a of open) {
      if (a.seniorId === v.id || blocked.has(a.seniorId) || taken.has(a.id)) continue;
      if ((roundCount.get(a.id) ?? 0) >= PER_ANNOUNCEMENT_PER_ROUND) continue;
      const key = `${v.id}:${a.id}`;
      if (suggested.has(key) || answered.has(key)) continue;
      const s = scoreMatch(a, v, distanceKm(v.geo, a.seniorGeo));
      if (s && s.score >= MIN_SCORE) {
        candidates.push({ vol: v, ann: a, score: s.score, reasons: s.reasons });
      }
    }
  }

  // Greedy: best pairs first, within per-volunteer quota and per-announcement round cap.
  candidates.sort((x, y) => y.score - x.score);
  const picked: Candidate[] = [];
  for (const c of candidates) {
    const left = quota.get(c.vol.id)!;
    const n = roundCount.get(c.ann.id) ?? 0;
    if (n >= PER_ANNOUNCEMENT_PER_ROUND) continue;
    if (left.regular > 0) left.regular--;
    else if (c.ann.urgency === "urgent" && left.urgent > 0) left.urgent--;
    else continue;
    roundCount.set(c.ann.id, n + 1);
    picked.push(c);
  }
  if (picked.length === 0) return 0;

  const rows = await Promise.all(
    picked.map(async (c) => ({
      volunteerId: c.vol.id,
      kind: "announcement" as const,
      announcementId: c.ann.id,
      score: c.score,
      reasons: c.reasons,
      text:
        (await reasonSentence({
          volunteerFirstName: c.vol.firstName,
          seniorFirstName: c.ann.seniorFirstName,
          addressForm: c.ann.addressForm,
          title: c.ann.title,
          reasons: c.reasons,
        }).catch(() => null)) ?? templateReasonText(c.ann.seniorFirstName, c.ann.title, c.reasons),
      sentAt: now,
    })),
  );
  const inserted = await q.insertSuggestions(rows);

  // Push mode only: someone who just opened the app doesn't need a notification.
  if (!opts.volunteerId) {
    await notifyMany(
      inserted.map((s) => {
        const c = picked.find((p) => p.vol.id === s.volunteerId && p.ann.id === s.announcementId)!;
        return {
          userId: s.volunteerId,
          kind: "suggestion_new" as const,
          params: { suggestionId: s.id, firstName: c.ann.seniorFirstName, title: c.ann.title },
        };
      }),
    );
  }
  return inserted.length;
}
