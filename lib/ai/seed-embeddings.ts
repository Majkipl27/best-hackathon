import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { announcementEmbeddingText, eventEmbeddingText } from "./embed-text";

/**
 * Pre-computed embeddings for the seed (milestone M2). A human computes them once with the
 * key (`lib/ai/scripts/seed-embeddings.ts`) and commits `lib/ai/seed-embeddings.json`; the
 * seed runner then loads them on every `pnpm db:seed`, so the demo reset needs no key.
 * Each vector carries a hash of the text it was made from: after a seed text changes, its
 * old vector is ignored (that row simply has no embedding until the script runs again).
 * No server-only imports: the seed runner (tsx) imports this file.
 */

export const SEED_EMBEDDINGS_PATH = path.join("lib", "ai", "seed-embeddings.json");

export interface SeedEmbeddingsFile {
  model: string;
  dim: number;
  createdAt: string;
  announcements: Record<string, { hash: string; vector: number[] }>;
  events: Record<string, { hash: string; vector: number[] }>;
}

export const textHash = (text: string) =>
  createHash("sha256").update(text).digest("hex").slice(0, 16);

type AnnouncementRow = { key: string; category: string; title: string; description?: string };
type EventRow = { key: string; title: string; description?: string; category: string };
type CategoryRow = { slug: string; namePl: string };

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await readFile(file, "utf8")) as T;
  } catch {
    return fallback;
  }
}

/** The text of every seeded announcement and event, keyed by its seed key. */
export async function seedEmbeddingTexts(seedDir: string) {
  const [announcements, events, categories] = await Promise.all([
    readJson<AnnouncementRow[]>(path.join(seedDir, "announcements.json"), []),
    readJson<EventRow[]>(path.join(seedDir, "events.json"), []),
    readJson<CategoryRow[]>(path.join(seedDir, "categories.json"), []),
  ]);
  const categoryName = new Map(categories.map((c) => [c.slug, c.namePl]));
  return {
    announcements: new Map(
      announcements.map((a) => [
        a.key,
        announcementEmbeddingText({
          title: a.title,
          description: a.description ?? "",
          categoryName: categoryName.get(a.category),
        }),
      ]),
    ),
    events: new Map(
      events.map((e) => [
        e.key,
        eventEmbeddingText({
          title: e.title,
          description: e.description ?? "",
          category: e.category,
        }),
      ]),
    ),
  };
}

/**
 * For the seed runner: vectors by seed key, only where the stored hash still matches the
 * current text. Missing file → empty maps (the demo works without embeddings, cut list #6).
 */
export async function loadSeedEmbeddings(seedDir: string, file = SEED_EMBEDDINGS_PATH) {
  const stored = await readJson<SeedEmbeddingsFile | null>(file, null);
  const texts = await seedEmbeddingTexts(seedDir);
  const pick = (
    current: Map<string, string>,
    saved: Record<string, { hash: string; vector: number[] }> | undefined,
  ) => {
    const out = new Map<string, number[]>();
    for (const [key, text] of current) {
      const entry = saved?.[key];
      if (entry && entry.hash === textHash(text)) out.set(key, entry.vector);
    }
    return out;
  };
  return {
    announcements: pick(texts.announcements, stored?.announcements),
    events: pick(texts.events, stored?.events),
  };
}
