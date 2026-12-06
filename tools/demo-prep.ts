/**
 * `pnpm demo:prep`: before recording the backup video (docs/nagranie-demo.md).
 * Resets the demo data on THIS machine (wipes the DB, sign-ins too), checks that the AI key
 * is in .env (presence only, no API call) and prints the two sign-ins.
 */
import "dotenv/config";

import { execSync } from "node:child_process";

console.log("1/3 Reset danych demo (pnpm db:reset-demo)…");
execSync("pnpm db:reset-demo", { stdio: "inherit" });

console.log("\n2/3 Klucze w .env (bez wywołania API):");
const has = (name: string) => (process.env[name]?.trim() ? "jest" : "BRAK");
console.log(`  ANTHROPIC_API_KEY: ${has("ANTHROPIC_API_KEY")}`);
console.log(`  VOYAGE_API_KEY:    ${has("VOYAGE_API_KEY")} (opcjonalny)`);
if (!process.env.ANTHROPIC_API_KEY?.trim()) {
  console.log("  ⚠ Bez ANTHROPIC_API_KEY rozmowa idzie na pytaniach zapasowych (bez dopytań).");
}

console.log(`
3/3 Logowanie (wszyscy zostali wylogowani), kod SMS: 000000
  lewe okno  Halina  600 000 001  (Prosty, głos)
  prawe okno Kuba    600 000 002  (Młody)

Po „Opublikuj” u Haliny: pnpm demo:tick, potem odśwież okno Kuby.`);
