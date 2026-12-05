import "server-only";

import { EMBEDDING_DIM } from "@/db/schema";
import { serverEnv } from "@/lib/env";

/**
 * Embeddings (PROJECT.md §8, §9): announcements and events are embedded so Matching can
 * compare a new announcement with what a volunteer helped with before (history_score).
 *
 * Provider decision (M1): Voyage `voyage-4` over its REST API (no extra npm dependency),
 * `output_dimension` = EMBEDDING_DIM (1024, fixed by the migration). Without VOYAGE_API_KEY,
 * or on any failure, embed() returns null and Matching scores on category + distance only
 * (cut list #6). Seed embeddings are pre-computed once by a human and committed (M2).
 */

const VOYAGE_URL = "https://api.voyageai.com/v1/embeddings";
export const EMBEDDING_MODEL = "voyage-4";
const TIMEOUT_MS = 8_000;

/** `document` for stored rows (announcements, events), `query` for what we search with. */
export type EmbedInput = "document" | "query";

export async function embed(texts: string[], inputType: EmbedInput): Promise<number[][] | null> {
  const key = serverEnv().VOYAGE_API_KEY;
  if (!key || texts.length === 0) return null;
  try {
    const res = await fetch(VOYAGE_URL, {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        input: texts,
        model: EMBEDDING_MODEL,
        input_type: inputType,
        output_dimension: EMBEDDING_DIM,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) {
      console.warn(`[ai] embed: HTTP ${res.status}, falling back`);
      return null;
    }
    const json = (await res.json()) as { data: { index: number; embedding: number[] }[] };
    const out = [...json.data].sort((a, b) => a.index - b.index).map((d) => d.embedding);
    if (out.length !== texts.length || out.some((v) => v.length !== EMBEDDING_DIM)) {
      console.warn("[ai] embed: unexpected response shape, falling back");
      return null;
    }
    return out;
  } catch {
    console.warn("[ai] embed: request failed, falling back");
    return null;
  }
}

export async function embedOne(text: string, inputType: EmbedInput): Promise<number[] | null> {
  return (await embed([text], inputType))?.[0] ?? null;
}

/** Matching's name: one stored-row (document) embedding, null when unavailable. */
export const embedText = (text: string) => embedOne(text, "document");

/** The text an announcement is embedded from; use the same builder everywhere. */
export function announcementEmbeddingText(a: {
  title: string;
  description: string;
  categoryName?: string;
}) {
  return [a.categoryName, a.title, a.description].filter(Boolean).join(". ");
}

/** The text an event is embedded from. */
export function eventEmbeddingText(e: { title: string; description: string; category: string }) {
  return [e.category, e.title, e.description].filter(Boolean).join(". ");
}
