import "server-only";

/**
 * Matching's only door to AI (PROJECT.md §20: AI only via lib/ai). Until lib/ai/embed.ts and the
 * reason-sentence helper land on main, these return null and callers use the fallbacks
 * (no embedding → history_score 0; template sentence). Swap the bodies, keep the signatures.
 */

/** Embedding of an announcement (title + description). Null = no key / not available yet. */
export async function embedAnnouncement(_text: string): Promise<number[] | null> {
  return null;
}

/** One friendly sentence from the reason fragments (Haiku). Null = use the template. */
export async function reasonSentence(_input: {
  seniorFirstName: string;
  addressForm: string | null;
  title: string;
  reasons: string[];
}): Promise<string | null> {
  return null;
}
