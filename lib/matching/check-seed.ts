/**
 * Scoring check on the real seed (dev tool, writes nothing):
 *
 *   ANTHROPIC_API_KEY= VOYAGE_API_KEY= pnpm tsx --env-file=.env --conditions=react-server lib/matching/check-seed.ts
 *
 * 1. The batch the worker would send now: who gets which announcement / event, score, reasons.
 * 2. The demo scene: Halina publishes „Pomoc z telefonem” live; which volunteers rank first.
 */
import { distanceKm, loadScoreVolunteers } from "./candidates";
import { planSuggestionBatch } from "./jobs";
import * as q from "./queries";
import { scoreMatch, type ScoreAnnouncement } from "./scoring";

async function main() {
  const plan = await planSuggestionBatch();
  console.log(`\n1. Batch the worker would send now: ${plan.length} suggestion(s)`);
  for (const c of plan) {
    const what = c.kind === "announcement" ? c.ann.title : `[event] ${c.ev.event.title}`;
    console.log(
      `  ${c.vol.firstName.padEnd(10)} ${c.score.toFixed(2)}  ${what}  ←  ${c.reasons.join(", ")}`,
    );
  }

  const halina = await q.profileByFirstName("Halina");
  const cat = await q.categoryBySlug("telefon-komputer");
  if (!halina || !cat) throw new Error("Seed without Halina or telefon-komputer");
  const demo: ScoreAnnouncement = {
    id: "demo",
    seniorId: halina.id,
    seniorFirstName: halina.firstName,
    categoryId: cat.id,
    categoryName: cat.namePl,
    mode: ["in_person"],
    urgency: "normal",
    whenText: "w tym tygodniu przed południem",
    startsAt: null,
    embedding: null,
  };
  const ranked = (await loadScoreVolunteers())
    .filter((v) => v.canHelp && v.id !== halina.id)
    .map((v) => ({ v, d: distanceKm(v.geo, halina.geo), s: null as ReturnType<typeof scoreMatch> }))
    .map((x) => ({ ...x, s: scoreMatch(demo, x.v, x.d) }))
    .filter((x) => x.s)
    .sort((a, b) => b.s!.score - a.s!.score);
  console.log(`\n2. Demo: Halina's „Pomoc z telefonem” → ${ranked.length} eligible volunteer(s)`);
  for (const { v, d, s } of ranked) {
    console.log(
      `  ${v.firstName.padEnd(10)} ${s!.score.toFixed(2)}  ${d == null ? "?" : d.toFixed(2)} km  ${v.suggestFrequency.padEnd(11)}  ${s!.reasons.join(", ")}`,
    );
  }
  process.exit(0);
}

void main();
