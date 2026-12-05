import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { loadSeedEmbeddings, seedEmbeddingTexts, textHash } from "../seed-embeddings";

describe("seed embeddings loader", () => {
  it("uses a vector only while its text is unchanged", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "seed-emb-"));
    await writeFile(
      path.join(dir, "categories.json"),
      JSON.stringify([{ slug: "zakupy", namePl: "Zakupy i apteka" }]),
    );
    await writeFile(
      path.join(dir, "announcements.json"),
      JSON.stringify([
        { key: "a1", category: "zakupy", title: "Zakupy", description: "Siatki" },
        { key: "a2", category: "zakupy", title: "Apteka", description: "Leki" },
      ]),
    );
    await writeFile(
      path.join(dir, "events.json"),
      JSON.stringify([{ key: "e1", title: "Bingo", description: "W bibliotece", category: "gry" }]),
    );
    const texts = await seedEmbeddingTexts(dir);
    expect(texts.announcements.get("a1")).toBe("Zakupy i apteka. Zakupy. Siatki");

    const file = path.join(dir, "emb.json");
    await writeFile(
      file,
      JSON.stringify({
        model: "voyage-4",
        dim: 3,
        createdAt: "2026-12-05T00:00:00Z",
        announcements: {
          a1: { hash: textHash(texts.announcements.get("a1")!), vector: [1, 0, 0] },
          a2: { hash: "stale", vector: [0, 1, 0] },
        },
        events: { e1: { hash: textHash(texts.events.get("e1")!), vector: [0, 0, 1] } },
      }),
    );
    const loaded = await loadSeedEmbeddings(dir, file);
    expect([...loaded.announcements.keys()]).toEqual(["a1"]);
    expect(loaded.events.get("e1")).toEqual([0, 0, 1]);
  });

  it("works without a file", async () => {
    const loaded = await loadSeedEmbeddings("db/seed-data", "/nonexistent/emb.json");
    expect(loaded.announcements.size).toBe(0);
  });
});
