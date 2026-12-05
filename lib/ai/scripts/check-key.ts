/**
 * HUMAN ONLY (CLAUDE.md: agents never make real AI calls). Checks the keys in .env:
 * one tiny structured call to Sonnet 5.5 and Haiku 5.5 through lib/ai/provider.ts, and one
 * embedding through lib/ai/embed.ts. Costs a fraction of a cent.
 *
 *   pnpm exec tsx --conditions=react-server lib/ai/scripts/check-key.ts
 */
import "dotenv/config";

import { z } from "zod";

import { embedOne } from "../embed";
import { getAiProvider, MODELS, type ModelTier } from "../provider";

async function main() {
  const provider = getAiProvider();
  if (!provider) {
    console.log("ANTHROPIC_API_KEY not set: the app runs on fallbacks.");
  } else {
    for (const tier of ["interview", "fast"] as ModelTier[]) {
      const t0 = Date.now();
      try {
        const out = await provider.structured({
          tier,
          system: "Answer in Polish.",
          messages: [{ role: "user", content: "Powiedz jednym słowem: dzień dobry." }],
          schema: z.object({ word: z.string() }),
          maxTokens: 500,
        });
        console.log(`OK  ${MODELS[tier]}  ${Date.now() - t0} ms  →`, out.word);
      } catch (err) {
        console.log(`ERR ${MODELS[tier]}  ${Date.now() - t0} ms  →`, String(err));
      }
    }
  }
  const t0 = Date.now();
  const v = await embedOne("Pomoc przy zakupach w czwartek rano", "document");
  console.log(
    v
      ? `OK  embeddings  ${Date.now() - t0} ms  → ${v.length} dims`
      : "Embeddings unavailable (no VOYAGE_API_KEY or error): matching uses category + distance.",
  );
}

main().then(() => process.exit(0));
