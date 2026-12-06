import type { StoredInterviewTurn } from "@/db/schema";

import { addressStyle } from "./address";
import { nextFallbackQuestion } from "./fallback-questions";
import { guessCategory } from "./heuristics";
import { normalizePl } from "./safety";

/**
 * The interview's shape (PROJECT.md §8), in code so it holds with and without the model:
 * explore everyday life → for each need ask only what is missing to publish it (the model
 * decides, 1–2 follow-ups) → when the need is complete, the app asks the closing question
 * → „tak” + a new need explores that one the same way, „nie, to wszystko” finishes.
 * Plain module (no DB, no model), so every rule here is unit-tested.
 */

/** Safety cap: senior answers before the interview finishes on its own. */
export const MAX_ANSWERS = 10;
/** Closing questions in one conversation before it finishes anyway (guards against loops). */
export const MAX_CLOSING = 3;

const CLOSING_START = "Czy jest jeszcze coś, co ";
const CLOSING_EXAMPLES = "Na przykład naprawa w domu, zakupy albo sprawa w urzędzie.";

/**
 * „Czy jest jeszcze coś, co sprawia Pani trudność albo co odkłada Pani na później? Na przykład
 * naprawa w domu, zakupy albo sprawa w urzędzie.” in the senior's address form. Two short
 * sentences (read aloud). Never „w czym pomóc”: seniors don't know what to ask for.
 */
export function closingQuestion(addressForm: string | null): string {
  const ask = {
    pani: "sprawia Pani trudność albo co odkłada Pani na później?",
    pan: "sprawia Panu trudność albo co odkłada Pan na później?",
    ty: "sprawia Ci trudność albo co odkładasz na później?",
    unknown: "sprawia trudność albo co czeka na później?",
  }[addressStyle(addressForm)];
  return `${CLOSING_START}${ask} ${CLOSING_EXAMPLES}`;
}

export function isClosingQuestion(text: string | undefined): boolean {
  return !!text?.startsWith(CLOSING_START);
}

/**
 * „Nie, to wszystko”, „Nie, dziękuję”, „Chyba nie”, „Nic więcej” → true.
 * „Nie, ale kran mi cieknie” or any answer that names a need → false (explore it).
 */
export function saysNoMore(answer: string): boolean {
  const t = normalizePl(answer);
  if (!t) return false;
  if (guessCategory(answer)) return false;
  if (/\b(ale|tylko ze|jeszcze (by|bym|trzeba|potrzebuje|chcial\w*))\b/.test(t)) return false;
  return /^(nie|nic|nie trzeba|to (juz )?wszystko|juz nic|(chyba|raczej|na razie) (nie|nic)|wszystko|dziekuje)\b/.test(
    t,
  );
}

function words(text: string): Set<string> {
  return new Set(
    normalizePl(text)
      .split(" ")
      .filter((w) => w.length > 2),
  );
}

/** true when `question` is (almost) a question already asked in this conversation. */
export function isRepeatedQuestion(question: string, transcript: StoredInterviewTurn[]): boolean {
  const q = words(question);
  if (!q.size) return false;
  return transcript
    .filter((t) => t.role === "assistant")
    .some((t) => {
      const a = words(t.text);
      const shared = [...q].filter((w) => a.has(w)).length;
      return shared / Math.max(q.size, a.size) >= 0.8;
    });
}

const userAnswers = (transcript: StoredInterviewTurn[]) =>
  transcript.filter((t) => t.role === "user").map((t) => t.text);

/**
 * Before the model is asked: should the interview finish now?
 * `transcript` already ends with the senior's newest answer.
 */
export function shouldFinishBeforeModel(transcript: StoredInterviewTurn[]): boolean {
  const answers = userAnswers(transcript);
  if (answers.length >= MAX_ANSWERS) return true;
  const last = transcript.at(-1);
  const asked = transcript.at(-2);
  return (
    last?.role === "user" &&
    asked?.role === "assistant" &&
    isClosingQuestion(asked.text) &&
    saysNoMore(last.text)
  );
}

export type NextStep = { kind: "ask"; question: string } | { kind: "finish" };

/**
 * After the model's turn (or without one): the next question, or finish.
 * - `modelDone`: the model says every need it heard is complete (next_question null).
 * - `modelQuestion`: the model's checked question (no slash forms), or null.
 * - no model at all (`modelDone` false, `modelQuestion` null): fixed questions; once an answer
 *   names a need, the closing question.
 */
export function nextStep(input: {
  transcript: StoredInterviewTurn[];
  addressForm: string | null;
  modelDone: boolean;
  modelQuestion: string | null;
}): NextStep {
  const { transcript, addressForm, modelDone, modelQuestion } = input;
  const closing = closingQuestion(addressForm);
  const closingAsked = transcript.filter(
    (t) => t.role === "assistant" && isClosingQuestion(t.text),
  ).length;
  const askClosing = (): NextStep =>
    closingAsked >= MAX_CLOSING ? { kind: "finish" } : { kind: "ask", question: closing };

  if (modelDone) return askClosing();
  if (modelQuestion && !isClosingQuestion(modelQuestion)) {
    if (!isRepeatedQuestion(modelQuestion, transcript)) {
      return { kind: "ask", question: modelQuestion };
    }
  } else if (modelQuestion) {
    // The model asked „anything else?” itself: use the app's fixed wording.
    return askClosing();
  }

  // No usable model question: the fixed path.
  const latest = transcript.at(-1);
  const namedNeed = latest?.role === "user" && guessCategory(latest.text) !== null;
  if (namedNeed) return askClosing();
  const fixed = nextFallbackQuestion(transcript, addressForm);
  if (fixed) return { kind: "ask", question: fixed };
  return closingAsked ? { kind: "finish" } : askClosing();
}
