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
