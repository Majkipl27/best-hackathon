import "dotenv/config";

import { readdir } from "node:fs/promises";
import path from "node:path";

/**
 * Seed runner: `pnpm db:seed`. Reads db/seed-data/*.json (owned by Pitch & data)
 * and inserts it in dependency order. Inserts are added in M1 together with the schema.
 */
async function main() {
  const dir = path.join(process.cwd(), "db/seed-data");
  const files = (await readdir(dir)).filter((f) => f.endsWith(".json"));
  if (files.length === 0) {
    console.log("seed: no files in db/seed-data yet, nothing to insert");
    return;
  }
  console.log(`seed: found ${files.join(", ")} (insert logic arrives with the schema)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
