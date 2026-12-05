/**
 * Matching score (PROJECT.md §9). Pure functions, no DB, so they are unit-tested directly.
 *
 *   score = 0.4*cat + 0.3*place + 0.15*time + 0.15*history + same_senior + urgency_bonus
 *
 * `scoreMatch` returns null when the pair is not eligible (wrong category with no history,
 * out of range, phone-only for someone who doesn't help by phone).
 */
import type { Availability } from "@/db/schema";
import type { HelpMode, Urgency } from "@/lib/types";

export type ScoreAnnouncement = {
  id: string;
  seniorId: string;
  seniorFirstName: string;
  categoryId: number;
  categoryName: string;
  mode: HelpMode[];
  urgency: Urgency;
  whenText: string;
  startsAt: Date | null;
  embedding: number[] | null;
};

export type ScoreVolunteer = {
  id: string;
  categoryIds: number[];
  availability: Availability;
  maxDistanceKm: number;
  acceptsPhoneHelp: boolean;
  /** Completed helps: category, senior and the announcement embedding. */
  history: { categoryId: number; seniorId: string; embedding: number[] | null }[];
};

export type ScoreOptions = {
  /** Browsing „Ogłoszenia w okolicy”: other categories are shown (lower score) instead of skipped. */
  browse?: boolean;
};

export type ScoreResult = {
  score: number;
  parts: {
    cat: number;
    place: number;
    time: number;
    history: number;
    sameSenior: number;
    urgency: number;
  };
  /** Short Polish fragments for the reason sentence, e.g. ["600 m od ciebie", "znasz temat: …"]. */
  reasons: string[];
};

export const WEIGHTS = { cat: 0.4, place: 0.3, time: 0.15, history: 0.15 } as const;
export const SAME_SENIOR_BONUS = 0.15;
export const URGENCY_BONUS: Record<Urgency, number> = { normal: 0, soon: 0.1, urgent: 0.2 };
/** Category score for other categories when browsing (pull, not push). */
const BROWSE_OTHER_CATEGORY = 0.3;

type Slot = keyof Availability;

const SLOT_WORDS: Record<Slot, RegExp> = {
  morning: /\b(rano|ranem|rana|przed ?południem|przedpołud\w*|do południa)\b/i,
  afternoon: /\b(po ?południu|popołud\w*|po obiedzie)\b/i,
  evening: /\b(wieczor\w*|wieczór)\b/i,
  weekend: /\b(sobot\w*|niedziel\w*|weekend\w*)\b/i,
};

const SLOT_REASON: Record<Slot, string> = {
  morning: "masz wolne przedpołudnia",
  afternoon: "masz wolne popołudnia",
  evening: "masz wolne wieczory",
  weekend: "masz wolne weekendy",
};

/** Which availability slots an announcement falls into: from startsAt, else from whenText words. */
export function announcementSlots(startsAt: Date | null, whenText: string): Slot[] {
  if (startsAt) {
    // Local time in Gliwice.
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Warsaw",
      hour: "numeric",
      hourCycle: "h23",
      weekday: "short",
    }).formatToParts(startsAt);
    const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 12);
    const weekday = parts.find((p) => p.type === "weekday")?.value ?? "";
    const slot: Slot = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
    return weekday === "Sat" || weekday === "Sun" ? ["weekend", slot] : [slot];
  }
  return (Object.keys(SLOT_WORDS) as Slot[]).filter((s) => SLOT_WORDS[s].test(whenText));
}

/** 1 if a slot of the announcement is free for the volunteer, 0 if none is, 0.5 if unknown. */
export function timeScore(
  availability: Availability,
  startsAt: Date | null,
  whenText: string,
): { score: number; slot: Slot | null } {
  const slots = announcementSlots(startsAt, whenText);
  if (slots.length === 0) return { score: 0.5, slot: null };
  // Weekend + a part of day: the weekend flag decides.
  const relevant: Slot[] = slots.includes("weekend") ? ["weekend"] : slots;
  const free = relevant.find((s) => availability[s]);
  return free ? { score: 1, slot: free } : { score: 0, slot: null };
}

export function cosine(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

/** "600 m" below 1 km (rounded to 100 m, at least 100 m), "1,2 km" above. */
export function formatDistance(km: number): string {
  if (km < 0.95) return `${Math.max(100, Math.round((km * 1000) / 100) * 100)} m`;
  return `${(Math.round(km * 10) / 10).toLocaleString("pl-PL")} km`;
}

export function scoreMatch(
  a: ScoreAnnouncement,
  v: ScoreVolunteer,
  distanceKm: number | null,
  opts: ScoreOptions = {},
): ScoreResult | null {
  const reasons: string[] = [];

  // ---- category ----
  const historyInCategory = v.history.some((h) => h.categoryId === a.categoryId);
  let cat: number;
  if (v.categoryIds.includes(a.categoryId)) cat = 1;
  else if (historyInCategory) cat = 0.6;
  else if (opts.browse) cat = BROWSE_OTHER_CATEGORY;
  else return null;
  if (historyInCategory) reasons.push(`znasz temat: ${a.categoryName.toLowerCase()}`);

  // ---- place ----
  const byPhone = a.mode.includes("phone") && v.acceptsPhoneHelp;
  const inPerson = a.mode.includes("in_person");
  let place: number;
  if (byPhone) {
    place = 1;
    if (distanceKm != null && distanceKm <= v.maxDistanceKm && inPerson) {
      reasons.unshift(`${formatDistance(distanceKm)} od ciebie`);
    } else {
      reasons.unshift("wystarczy rozmowa przez telefon");
    }
  } else if (inPerson) {
    if (distanceKm == null) place = 0.5;
    else {
      place = Math.max(0, 1 - distanceKm / v.maxDistanceKm);
      if (place === 0) return null;
      reasons.unshift(`${formatDistance(distanceKm)} od ciebie`);
    }
  } else {
    return null; // phone only, volunteer doesn't help by phone
  }

  // ---- time ----
  const t = timeScore(v.availability, a.startsAt, a.whenText);
  if (t.slot) reasons.push(SLOT_REASON[t.slot]);

  // ---- history (embeddings) ----
  let history = 0;
  if (a.embedding) {
    for (const h of v.history) {
      if (h.embedding) history = Math.max(history, cosine(a.embedding, h.embedding));
    }
  }
  history = Math.max(0, Math.min(1, history));

  // ---- bonuses ----
  const sameSenior = v.history.some((h) => h.seniorId === a.seniorId) ? SAME_SENIOR_BONUS : 0;
  if (sameSenior) reasons.push(`${a.seniorFirstName} już cię zna`);
  const urgency = URGENCY_BONUS[a.urgency];
  if (a.urgency === "urgent") reasons.push("to pilne");

  const score =
    WEIGHTS.cat * cat +
    WEIGHTS.place * place +
    WEIGHTS.time * t.score +
    WEIGHTS.history * history +
    sameSenior +
    urgency;

  return {
    score: Math.round(score * 1000) / 1000,
    parts: { cat, place, time: t.score, history, sameSenior, urgency },
    reasons,
  };
}

/** Template reason sentence, used when the AI sentence is unavailable (no key, timeout). */
export function templateReasonText(
  seniorFirstName: string,
  title: string,
  reasons: string[],
): string {
  const head = `${seniorFirstName} prosi o pomoc: „${title}”.`;
  if (reasons.length === 0) return head;
  const tail = reasons.join(", ");
  return `${head} ${tail.charAt(0).toUpperCase()}${tail.slice(1)}.`;
}

// ---- event invitations (§9: helped at the same organization or a similar event, free then) ----

export type ScoreEvent = {
  id: string;
  orgName: string;
  startsAt: Date;
  /** Helpers still missing (volunteersNeeded - helpersGoing), > 0. */
  helpersMissing: number;
  /** Volunteers who helped at a past event of the same organization. */
  pastHelperIds: string[];
  embedding: number[] | null;
};

/** Embeddings of the volunteer's completed helps and past helper events, for similarity. */
export type EventHistory = number[][];

/** Category „Towarzystwo na wydarzeniu”: an explicit wish to help at events. */
export const EVENT_CATEGORY_SLUG = "wydarzenie";
const EVENT_SIMILAR = 0.5;

export function scoreEventMatch(
  e: ScoreEvent,
  v: ScoreVolunteer,
  distanceKm: number | null,
  opts: { history: EventHistory; wantsEvents: boolean },
): ScoreResult | null {
  const reasons: string[] = [];

  // Free at that time: required (the start time is known).
  const t = timeScore(v.availability, e.startsAt, "");
  if (t.score < 1) return null;

  let similar = 0;
  if (e.embedding) {
    for (const h of opts.history) similar = Math.max(similar, cosine(e.embedding, h));
  }
  similar = Math.max(0, Math.min(1, similar));

  const helpedOrg = e.pastHelperIds.includes(v.id);
  let cat: number;
  if (helpedOrg) cat = 1;
  else if (opts.wantsEvents) cat = 0.6;
  else if (similar >= EVENT_SIMILAR) cat = 0.5;
  else return null;

  let place = 0.5;
  if (distanceKm != null) {
    place = Math.max(0, 1 - distanceKm / v.maxDistanceKm);
    if (place === 0) return null;
    reasons.push(`${formatDistance(distanceKm)} od ciebie`);
  }
  if (helpedOrg) reasons.push(`znasz to miejsce: ${e.orgName}`);
  else if (similar >= EVENT_SIMILAR) reasons.push("podobne do twojej wcześniejszej pomocy");
  if (t.slot) reasons.push(SLOT_REASON[t.slot]);
  reasons.push(
    e.helpersMissing === 1 ? "brakuje jeszcze 1 osoby" : `brakuje jeszcze ${e.helpersMissing} osób`,
  );

  const score =
    WEIGHTS.cat * cat + WEIGHTS.place * place + WEIGHTS.time * t.score + WEIGHTS.history * similar;
  return {
    score: Math.round(score * 1000) / 1000,
    parts: { cat, place, time: t.score, history: similar, sameSenior: 0, urgency: 0 },
    reasons,
  };
}

const eventWhen = new Intl.DateTimeFormat("pl-PL", {
  weekday: "long",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Warsaw",
});

/** Template invitation sentence: „Bingo w bibliotece” (Biblioteka Miejska), środa 9 grudnia 17:00. … */
export function templateEventText(
  title: string,
  orgName: string,
  startsAt: Date,
  reasons: string[],
): string {
  const head = `„${title}” (${orgName}), ${eventWhen.format(startsAt)}. Przyda się pomoc.`;
  if (reasons.length === 0) return head;
  const tail = reasons.join(", ");
  return `${head} ${tail.charAt(0).toUpperCase()}${tail.slice(1)}.`;
}
