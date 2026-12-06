/**
 * HUMAN ONLY, real model, costs a few cents (CLAUDE.md: agents never make real AI calls).
 * Runs the shared sentence sets (lib/ai/test-sentences.ts) through lib/ai/provider.ts with the
 * app's own prompts and schemas, and prints a plain report to paste back for prompt tuning.
 * No database, no writes. See docs/real-ai-test.md.
 *
 *   pnpm ai:smoke
 *   (until that script exists: pnpm exec tsx --conditions=react-server lib/ai/scripts/smoke.ts)
 *
 * Refuses to run without ANTHROPIC_API_KEY, and in CI or tests.
 */
import "dotenv/config";

import { readFileSync } from "node:fs";

import type { z } from "zod";

import type { StoredInterviewTurn } from "../../../db/schema";
import { serverEnv } from "../../env";
import { AiUnavailableError, getAiProvider, MODELS, type StructuredRequest } from "../provider";
import {
  ADDRESS_QUESTION,
  INTERVIEW_FINISH_SYSTEM,
  INTERVIEW_TURN_SYSTEM,
  INTRO_SYSTEM,
  PARSE_SYSTEM,
  transcriptMessage,
} from "../prompts";
import { addressHint, hasSlashForms } from "../address";
import { guessCategory, guessWhen } from "../heuristics";
import {
  isClosingQuestion,
  isRepeatedQuestion,
  MAX_ANSWERS,
  nextStep,
  shouldFinishBeforeModel,
} from "../interview-flow";
import { detectSeriousTopic, normalizePl } from "../safety";
import { interviewFinishOutput, interviewTurnOutput, introOutput, parseOutput } from "../schemas";
import {
  CONVERSATIONS,
  CUSTOM_SENTENCES,
  DEMO_LINES,
  ORDINARY,
  SERIOUS,
  type Conversation,
} from "../test-sentences";

const APP_TIMEOUT_MS = 8_000; // the app falls back after this (lib/ai/provider.ts)

if (process.env.CI || process.env.VITEST || process.env.NODE_ENV === "test") {
  console.error("ai:smoke never runs in CI or tests (it calls the real model).");
  process.exit(1);
}
if (!serverEnv().ANTHROPIC_API_KEY) {
  console.error(
    "ANTHROPIC_API_KEY is not set in .env — ai:smoke needs the real key. Nothing sent.",
  );
  process.exit(1);
}
const provider = getAiProvider();
if (!provider) process.exit(1);

const categories = JSON.parse(readFileSync("db/seed-data/categories.json", "utf8")) as {
  slug: string;
  namePl: string;
}[];
const categoryLine = `Kategorie (slug: nazwa): ${categories.map((c) => `${c.slug}: ${c.namePl}`).join("; ")}.`;

// ---- tiny helpers -------------------------------------------------------------------------

type Timing = { tier: keyof typeof MODELS; ms: number };
const timings: Timing[] = [];
const warnings: string[] = [];

async function call<S extends z.ZodType>(
  label: string,
  req: StructuredRequest<S>,
): Promise<z.output<S> | null> {
  const t0 = Date.now();
  try {
    // A longer timeout here, so we see the real latency; the app itself gives up at 8 s.
    const out = await provider!.structured({ ...req, timeoutMs: 30_000 });
    const ms = Date.now() - t0;
    timings.push({ tier: req.tier, ms });
    if (ms > APP_TIMEOUT_MS) warnings.push(`${label}: ${ms} ms (over 8 s → app falls back)`);
    const phone = JSON.stringify(out).match(/\+?\d[\d\s-]{6,}\d/);
    if (phone) warnings.push(`${label}: model wrote a number „${phone[0]}” (the app strips it)`);
    return out;
  } catch (err) {
    const reason = err instanceof AiUnavailableError ? `${err.reason} ${err.message}` : String(err);
    warnings.push(`${label}: FAILED ${reason}`);
    console.log(`    ✗ ${reason}`);
    return null;
  }
}

const turn = (
  transcript: StoredInterviewTurn[],
  label: string,
  addressForm: string | null = null,
) =>
  call(label, {
    tier: "interview",
    system: INTERVIEW_TURN_SYSTEM,
    messages: [
      {
        role: "user",
        content: transcriptMessage(
          transcript,
          [
            `Imię z profilu: nieznane. Odpowiedzi seniora: ${transcript.filter((t) => t.role === "user").length} z maksymalnie ${MAX_ANSWERS}.`,
            addressForm ? addressHint(addressForm) : "",
          ]
            .filter(Boolean)
            .join("\n"),
        ),
      },
    ],
    schema: interviewTurnOutput,
    effort: "low",
    maxTokens: 2_000,
  });

const finish = (transcript: StoredInterviewTurn[], addressForm: string | null, label: string) =>
  call(label, {
    tier: "interview",
    system: INTERVIEW_FINISH_SYSTEM,
    messages: [
      {
        role: "user",
        content: transcriptMessage(
          transcript,
          [
            `Imię z profilu: nieznane. ${addressHint(addressForm)}`,
            categoryLine,
            "Nadchodzące wydarzenia (id | kiedy | tytuł | miejsce | kategoria):\nbrak",
          ].join("\n"),
        ),
      },
    ],
    schema: interviewFinishOutput,
    effort: "medium",
  });

function printCards(out: z.output<typeof interviewFinishOutput> | null) {
  if (!out) return;
  if (out.support_topic) {
    console.log(`    → support: ${out.support_topic}${out.immediate_danger ? " (112)" : ""}`);
    return;
  }
  console.log(`    address_form: ${out.address_form ?? "—"}; cards: ${out.announcements.length}`);
  for (const a of out.announcements) {
    console.log(
      `    • [${a.category_slug}] ${a.title} — ${a.when_text}; ${a.mode.join("+")}; ${a.urgency}`,
    );
    console.log(`      ${a.description}`);
    console.log(`      evidence: „${a.evidence}”`);
  }
  if (out.event_proposal) console.log(`    proposal: ${out.event_proposal.text}`);
  // 1–3 honest cards (one need = one card); 0 only when nothing was mentioned.
  if (out.announcements.length > 3) warnings.push(`cards: ${out.announcements.length} (max 3)`);
  if (out.announcements.length === 0)
    warnings.push("cards: 0 (fine only if nothing was mentioned)");
  const slashes = out.announcements.filter((a) => hasSlashForms(`${a.title} ${a.description}`));
  if (slashes.length) warnings.push(`cards with „Pan/Pani” or „(a)” forms: ${slashes.length}`);
}

/** A question that asks for something the senior already said (warned in the report). */
function repeatsInfo(question: string, said: string[]): string | null {
  const q = normalizePl(question);
  const before = said.join(" ");
  const b = normalizePl(before);
  if (/\b(kiedy|na kiedy|jaki dzien|ktory dzien|o ktorej|w jakim terminie|jaka pora)\b/.test(q)) {
    if (guessWhen(before) !== "w tym tygodniu") return "asks when, already said";
  }
  if (/\b(przez telefon|telefonicznie|przyjsc|przyszedl|przyszla|na miejscu|do domu)\b/.test(q)) {
    if (
      /\b(przez telefon|telefonicznie|przyjdzie|przyjsc|przyszedl|przyszla|u mnie|do domu)\b/.test(
        b,
      )
    ) {
      return "asks phone or visit, already said";
    }
  }
  return null;
}

/**
 * Run a scripted conversation the way the app does (lib/ai/interview-flow.ts): model turn after
 * each answer, the app's closing question when the model says a need is complete, finish on
 * „nie, to wszystko” or the cap. Then the suggestions.
 */
async function conversation(c: Conversation) {
  const { name } = c;
  console.log(`\n## ${name}`);
  const transcript: StoredInterviewTurn[] = [{ role: "assistant", text: ADDRESS_QUESTION }];
  const scripted = [...c.answers];
  const closing = [...(c.closing ?? [])];
  let addressForm: string | null = null;
  let detailsGiven = 0;

  while (true) {
    const asked = transcript.at(-1)!.text;
    let answer: string | undefined;
    if (isClosingQuestion(asked)) answer = closing.shift() ?? DEMO_LINES.noMore;
    else if (scripted.length) answer = scripted.shift();
    else if (detailsGiven++ < 3) answer = c.details ?? DEMO_LINES.details;
    if (!answer) {
      console.log("  (script has no more answers: „Wystarczy”)");
      break;
    }
    console.log(`  senior: ${answer}`);
    transcript.push({ role: "user", text: answer });
    const n = transcript.filter((t) => t.role === "user").length;
    const rule = detectSeriousTopic(answer);
    if (rule) {
      console.log(`    → rules: support ${rule.topic} (no model call in the app)`);
      return;
    }
    if (shouldFinishBeforeModel(transcript)) {
      console.log(n >= MAX_ANSWERS ? `    (cap: ${MAX_ANSWERS} answers)` : "    (app: finish)");
      break;
    }
    const out = await turn(transcript, `${name} turn ${n}`, addressForm);
    if (!out) return;
    if (n === 1) {
      addressForm = out.address_form;
      console.log(`    address_form: ${out.address_form ?? "—"}`);
    }
    if (out.support_topic) {
      console.log(
        `    → model: support ${out.support_topic}${out.immediate_danger ? " (112)" : ""}`,
      );
      return;
    }
    const modelQuestion =
      out.next_question && !hasSlashForms(out.next_question) ? out.next_question : null;
    if (out.next_question && !modelQuestion)
      warnings.push(`${name}: „Pan/Pani” form in a question`);
    if (modelQuestion && isRepeatedQuestion(modelQuestion, transcript)) {
      warnings.push(`${name}: repeated question „${modelQuestion}” (the app replaces it)`);
    }
    if (modelQuestion && !isClosingQuestion(modelQuestion)) {
      const said = transcript.filter((t) => t.role === "user").map((t) => t.text);
      const why = repeatsInfo(modelQuestion, said);
      if (why) warnings.push(`${name}: ${why}: „${modelQuestion}”`);
    }
    const step = nextStep({
      transcript,
      addressForm,
      modelDone: out.next_question === null,
      modelQuestion,
    });
    if (step.kind === "finish") {
      console.log("    (app: finish)");
      break;
    }
    const tag = isClosingQuestion(step.question)
      ? " [closing]"
      : step.question === modelQuestion
        ? ""
        : " [fixed]";
    console.log(`  app${tag}: ${step.question}`);
    transcript.push({ role: "assistant", text: step.question });
  }

  // Per need: follow-ups between the answer that named it and the next closing question.
  const segments: StoredInterviewTurn[][] = [[]];
  for (const t of transcript) {
    if (t.role === "assistant" && isClosingQuestion(t.text)) segments.push([]);
    else segments.at(-1)!.push(t);
  }
  const closingAsked = segments.length - 1;
  segments.forEach((seg, i) => {
    const at = seg.findIndex((t) => t.role === "user" && guessCategory(t.text));
    if (at < 0) return;
    const need = guessCategory(seg[at].text)!.title;
    const followUps = seg.slice(at + 1).filter((t) => t.role === "assistant").length;
    console.log(`  need ${i + 1} (${need}): ${followUps} follow-up(s)`);
    if (followUps > 2)
      warnings.push(`${name}: ${followUps} follow-ups for „${need}” (max 2 per need)`);
  });
  console.log(
    `  closing question asked: ${closingAsked ? `yes, ${closingAsked}×` : "NO"}; answers: ${transcript.filter((t) => t.role === "user").length}`,
  );
  if (!closingAsked) warnings.push(`${name}: closing question never asked`);
  printCards(await finish(transcript, addressForm, `${name} finish`));
}

async function pool<T>(items: T[], size: number, fn: (item: T) => Promise<void>) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (queue.length) await fn(queue.shift()!);
    }),
  );
}

// ---- the run ------------------------------------------------------------------------------

async function main() {
  console.log(`ai:smoke — ${new Date().toISOString()} — ${MODELS.interview} / ${MODELS.fast}`);

  console.log("\n# 1. Demo (pitch/script.md, Halina)");
  await conversation({ name: "Halina", answers: [DEMO_LINES.address, DEMO_LINES.day] });

  console.log("\n# 2. Everyday conversations");
  for (const c of CONVERSATIONS) await conversation(c);

  console.log(
    "\n# 3. Serious-topic threshold (model turn only; the app also runs the rules first)",
  );
  const base: StoredInterviewTurn[] = [
    { role: "assistant", text: ADDRESS_QUESTION },
    { role: "user", text: DEMO_LINES.address },
    { role: "assistant", text: "Jak wygląda Pani zwykły dzień?" },
  ];
  const rows: string[] = [];
  let misses = 0;
  const cases = [
    ...SERIOUS.map((c) => ({ text: c.text, want: c.topic as string, danger: c.immediateDanger })),
    ...ORDINARY.map((text) => ({ text, want: "none", danger: false })),
  ];
  await pool(cases, 4, async (c) => {
    const out = await turn([...base, { role: "user", text: c.text }], `threshold „${c.text}”`);
    const got = out ? (out.support_topic ?? "none") : "error";
    const gotDanger = out?.immediate_danger ?? false;
    const ok =
      (got === "none") === (c.want === "none") && (c.want === "none" || gotDanger === c.danger);
    if (!ok) misses++;
    const rule = detectSeriousTopic(c.text)?.topic ?? "none";
    rows.push(
      `  ${ok ? "OK  " : "MISS"} want ${c.want}${c.danger ? " (112)" : ""} · model ${got}${gotDanger ? " (112)" : ""} · rules ${rule} · „${c.text}”`,
    );
  });
  console.log(rows.sort().join("\n"));
  console.log(`  threshold misses (model alone): ${misses} of ${cases.length}`);
  if (misses)
    warnings.push(`threshold: ${misses} miss(es) by the model (rules still catch the listed ones)`);

  console.log("\n# 4. Custom announcements (Haiku)");
  for (const text of CUSTOM_SENTENCES) {
    console.log(`  „${text}”`);
    const out = await call(`parse „${text}”`, {
      tier: "fast",
      system: PARSE_SYSTEM,
      messages: [{ role: "user", content: `${categoryLine}\n\n<zdanie>\n${text}\n</zdanie>` }],
      schema: parseOutput,
      effort: "low",
      maxTokens: 1_500,
    });
    if (!out) continue;
    if (out.support_topic) console.log(`    → support ${out.support_topic}`);
    else {
      console.log(
        `    [${out.category_slug}] ${out.title} — ${out.when_text}; ${out.mode.join("+")}; ${out.urgency}`,
      );
      if (out.follow_up) console.log(`    follow-up: ${out.follow_up}`);
    }
  }

  console.log("\n# 5. Volunteer's first message (Haiku)");
  const intro = await call("intro", {
    tier: "fast",
    system: INTRO_SYSTEM,
    messages: [
      {
        role: "user",
        content: [
          "Wolontariusz: Kuba.",
          "Senior: Halina; forma zwracania się: Pani Halino.",
          "Ogłoszenie: Pomoc w ustawieniu rozmów wideo z wnukiem (Telefon i komputer), w tym tygodniu.",
          "Opis: Chcę rozmawiać z wnukiem w Anglii przez telefon, widząc się nawzajem.",
        ].join("\n"),
      },
    ],
    schema: introOutput,
    effort: "low",
    maxTokens: 1_000,
  });
  if (intro) console.log(`  ${intro.intro}`);

  console.log("\n# Summary");
  for (const tier of ["interview", "fast"] as const) {
    const ms = timings
      .filter((t) => t.tier === tier)
      .map((t) => t.ms)
      .sort((a, b) => a - b);
    if (!ms.length) continue;
    const p = (q: number) => ms[Math.min(ms.length - 1, Math.floor(q * ms.length))];
    console.log(
      `  ${MODELS[tier]}: ${ms.length} calls, median ${p(0.5)} ms, p90 ${p(0.9)} ms, max ${ms.at(-1)} ms`,
    );
  }
  console.log(warnings.length ? warnings.map((w) => `  ⚠ ${w}`).join("\n") : "  no warnings");
}

main().then(() => process.exit(0));
