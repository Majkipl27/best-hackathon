import "server-only";

import { announcementEmbeddingText, embedOne } from "@/lib/ai/embed";
import { suggestionReasonSentence } from "@/lib/ai/reason";

/**
 * Matching's only door to AI (PROJECT.md §20: AI only via lib/ai). Both return null without
 * keys or on failure: no embedding → history_score 0; no sentence → template in scoring.ts.
 * Runs in the worker too (lib/ai doesn't import lib/http).
 */

/** Stored embedding of an announcement; same text builder as lib/ai uses everywhere. */
export async function embedAnnouncement(a: {
  title: string;
  description: string;
  categoryName: string;
}): Promise<number[] | null> {
  return embedOne(announcementEmbeddingText(a), "document");
}

/** One friendly sentence from the reason fragments (Haiku). Null = use the template. */
export async function reasonSentence(input: {
  volunteerFirstName?: string;
  seniorFirstName: string;
  addressForm: string | null;
  title: string;
  reasons: string[];
}): Promise<string | null> {
  return suggestionReasonSentence(input);
}
