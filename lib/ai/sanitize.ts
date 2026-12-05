import type { HelpMode, SuggestedAnnouncement } from "@/lib/types";

import type { AnnouncementOutput } from "./schemas";

/** Clip a model string to the contract limit, on a word boundary when possible. */
export function clip(text: string, max: number): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

/** Phone numbers are never written by the AI (§5.2): drop any digit run that looks like one. */
export function stripPhoneNumbers(text: string): string {
  return text.replace(/(\+?\d[\d\s-]{6,}\d)/g, "…");
}

function safeText(text: string, max: number) {
  return clip(stripPhoneNumbers(text), max);
}

/** Model announcement → §21 SuggestedAnnouncement, or null when it's unusable. */
export function toSuggested(
  a: AnnouncementOutput,
  knownSlugs: Set<string>,
): SuggestedAnnouncement | null {
  const title = safeText(a.title, 120);
  if (!title) return null;
  const mode = [...new Set(a.mode)] as HelpMode[];
  return {
    categorySlug: knownSlugs.has(a.category_slug) ? a.category_slug : "inne",
    title,
    description: safeText(a.description, 1000),
    whenText: safeText(a.when_text, 200) || "w tym tygodniu",
    mode: mode.length ? mode : ["in_person"],
    urgency: a.urgency,
    evidence: safeText(a.evidence, 500),
  };
}

const STOP = new Set([
  "jest",
  "mnie",
  "sobie",
  "kogos",
  "ktory",
  "ktora",
  "bardzo",
  "tylko",
  "jeszcze",
]);

const DOCTOR = /^(lekarz|okulist|przychodn|wizyt|szpital|badani|rehabilit)/;

function words(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/ł/g, "l")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 3 && !STOP.has(w)),
  );
}

/**
 * One need = one card: drop a card in a category already used, or whose evidence mostly
 * repeats an earlier card's (e.g. [lekarz] and [transport] for the same visit, quoted from
 * the same words). Order is kept, so the model's first choice wins.
 */
export function dropOverlapping(cards: SuggestedAnnouncement[]): SuggestedAnnouncement[] {
  const kept: { card: SuggestedAnnouncement; words: Set<string> }[] = [];
  for (const card of cards) {
    const w = words(`${card.evidence} ${card.title}`);
    const dup = kept.some((k) => {
      if (k.card.categorySlug === card.categorySlug) return true;
      // A ride to the doctor is part of the doctor card, not a second need.
      if (
        ((k.card.categorySlug === "lekarz" && card.categorySlug === "transport") ||
          (k.card.categorySlug === "transport" && card.categorySlug === "lekarz")) &&
        [...w, ...k.words].some((x) => DOCTOR.test(x))
      ) {
        return true;
      }
      const shared = [...w].filter((x) => k.words.has(x)).length;
      return shared >= 2 && shared / Math.min(w.size, k.words.size) >= 0.5;
    });
    if (!dup) kept.push({ card, words: w });
  }
  return kept.map((k) => k.card);
}
