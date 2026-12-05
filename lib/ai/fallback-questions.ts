import type { StoredInterviewTurn } from "@/db/schema";

import { addressStyle } from "./address";
import { ADDRESS_QUESTION } from "./prompts";

/**
 * Interview questions used without the model (no key, timeout). They follow the address
 * form: „Pani” / „Pan” forms, informal „ty” on a first-name basis, neutral when unknown.
 * Plain module (no DB), so the rules are unit-tested.
 */
const QUESTIONS: Record<"pani" | "pan" | "ty" | "unknown", string[]> = {
  pani: [
    "Jak wygląda Pani zwykły dzień?",
    "Co ostatnio sprawiło Pani kłopot?",
    "Z kim Pani najczęściej rozmawia?",
    "Czy jest coś, czego dawno Pani nie robiła, a chciałaby?",
    "Czy coś w domu wymaga naprawy albo pomocy?",
  ],
  pan: [
    "Jak wygląda Pana zwykły dzień?",
    "Co ostatnio sprawiło Panu kłopot?",
    "Z kim Pan najczęściej rozmawia?",
    "Czy jest coś, czego dawno Pan nie robił, a chciałby?",
    "Czy coś w domu wymaga naprawy albo pomocy?",
  ],
  ty: [
    "Jak wygląda Twój zwykły dzień?",
    "Co ostatnio sprawiło Ci kłopot?",
    "Z kim najczęściej rozmawiasz?",
    "Czy jest coś, co kiedyś sprawiało Ci radość, a teraz trudno to zrobić?",
    "Czy coś w domu wymaga naprawy albo pomocy?",
  ],
  unknown: [
    "Jak wygląda zwykły dzień?",
    "Co ostatnio sprawiło kłopot?",
    "Kto najczęściej odwiedza albo dzwoni?",
    "Czy jest coś, co dawniej sprawiało radość, a teraz trudno to zrobić?",
    "Czy coś w domu wymaga naprawy albo pomocy?",
  ],
};

export function fallbackQuestions(addressForm: string | null): string[] {
  return QUESTIONS[addressStyle(addressForm)];
}

/** The first question: how to address the senior, or a greeting when we already know it. */
export function openingQuestion(addressForm: string | null): string {
  if (!addressForm) return ADDRESS_QUESTION;
  return `Dzień dobry, ${addressForm}! ${fallbackQuestions(addressForm)[0]}`;
}

/** The next fixed question not asked yet in this conversation, or null when all are used. */
export function nextFallbackQuestion(
  transcript: StoredInterviewTurn[],
  addressForm: string | null,
): string | null {
  const asked = transcript.filter((t) => t.role === "assistant").map((t) => t.text);
  return fallbackQuestions(addressForm).find((qn) => !asked.some((a) => a.endsWith(qn))) ?? null;
}
