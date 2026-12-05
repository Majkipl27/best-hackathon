/**
 * HUMAN ONLY (CLAUDE.md: agents never make real AI calls). Embeds every seeded announcement
 * and event with Voyage (lib/ai/embed.ts) and writes lib/ai/seed-embeddings.json; commit it.
 * Only texts that are new or changed since the last run are sent (two calls at most, < 1 cent).
 *
 *   pnpm exec tsx --conditions=react-server lib/ai/scripts/seed-embeddings.ts [seed-dir]
 *
 * seed-dir defaults to db/seed-data. Needs VOYAGE_API_KEY in .env.
 */
import "dotenv/config";

import { readFile, writeFile } from "node:fs/promises";

import { EMBEDDING_DIM } from "../../../db/schema";
import { serverEnv } from "../../env";
import { embed, EMBEDDING_MODEL } from "../embed";
import {
  SEED_EMBEDDINGS_PATH,
  seedEmbeddingTexts,
  textHash,
  type SeedEmbeddingsFile,
} from "../seed-embeddings";

/** 5 decimals keep cosine similarity intact and halve the file size. */
const round = (v: number[]) => v.map((x) => Math.round(x * 1e5) / 1e5);

async function main() {
  const seedDir = process.argv[2] ?? "db/seed-data";
  if (!serverEnv().VOYAGE_API_KEY) {
    console.error("VOYAGE_API_KEY is not set in .env — nothing to do.");
    process.exit(1);
  }

  let previous: SeedEmbeddingsFile | null = null;
  try {
    previous = JSON.parse(await readFile(SEED_EMBEDDINGS_PATH, "utf8")) as SeedEmbeddingsFile;
    if (previous.model !== EMBEDDING_MODEL || previous.dim !== EMBEDDING_DIM) previous = null;
  } catch {
    previous = null;
  }

  const texts = await seedEmbeddingTexts(seedDir);
  const out: SeedEmbeddingsFile = {
    model: EMBEDDING_MODEL,
    dim: EMBEDDING_DIM,
    createdAt: new Date().toISOString(),
    announcements: {},
    events: {},
  };

  for (const kind of ["announcements", "events"] as const) {
    const todo: [string, string][] = [];
    for (const [key, text] of texts[kind]) {
      const old = previous?.[kind][key];
      if (old && old.hash === textHash(text)) out[kind][key] = old;
      else todo.push([key, text]);
    }
    if (todo.length) {
      const vectors = await embed(
        todo.map(([, t]) => t),
        "document",
      );
      if (!vectors) {
        console.error(`Embedding ${kind} failed (see the warning above). Nothing written.`);
        process.exit(1);
      }
      todo.forEach(([key, text], i) => {
        out[kind][key] = { hash: textHash(text), vector: round(vectors[i]) };
      });
    }
    console.log(`${kind}: ${texts[kind].size} rows, ${todo.length} embedded now`);
  }

  await writeFile(SEED_EMBEDDINGS_PATH, `${JSON.stringify(out)}\n`);
  console.log(`Wrote ${SEED_EMBEDDINGS_PATH}. Commit it; \`pnpm db:seed\` loads it.`);
}

main().then(() => process.exit(0));
