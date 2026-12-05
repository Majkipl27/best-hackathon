import "server-only";

import type { StoredInterviewTurn } from "@/db/schema";
import { getProfile, updateProfile } from "@/lib/account/service";
import { conflict, notFound } from "@/lib/http";
import type { InterviewResult, SupportTopic } from "@/lib/types";

import { announcementsFromAnswers, guessAddressForm } from "./heuristics";
import { tryStructured } from "./provider";
import { INTERVIEW_FINISH_SYSTEM, INTERVIEW_TURN_SYSTEM, transcriptMessage } from "./prompts";
import * as q from "./queries";
import { detectSeriousTopic } from "./safety";
import { clip, stripPhoneNumbers, toSuggested } from "./sanitize";
import { interviewFinishOutput, interviewTurnOutput } from "./schemas";

/**
 * Senior AI interview (PROJECT.md §5.2, §8). One POST = one turn:
 *   no sessionId            → new session, opening question (fixed text, no model call)
 *   sessionId + answer      → safety check → next question, or suggestions when enough
 *   sessionId, no answer    → „Wystarczy”: suggestions now
 * A serious topic closes the session ('support'): no further model calls, 409 on new turns,
 * and the crisis answer is not stored.
 */

/** Senior answers before the interview finishes on its own (~6 questions, §5.2). */
export const MAX_ANSWERS = 6;

export const ADDRESS_QUESTION =
  "Dzień dobry! Jak mam się do Pani lub Pana zwracać? Po imieniu, czy na przykład „Pani Halino”?";

type Gender = "f" | "m" | null;

function genderOf(addressForm: string | null): Gender {
  if (!addressForm) return null;
  if (/^Pani\b/.test(addressForm)) return "f";
  if (/^Pan(ie)?\b/.test(addressForm)) return "m";
  return null;
}

/** Questions used when the model is unavailable. Neutral unless the gender is clear. */
const FALLBACK_QUESTIONS: Record<"f" | "m" | "n", string[]> = {
  f: [
    "Jak wygląda Pani zwykły dzień?",
    "Co ostatnio sprawiło Pani kłopot?",
    "Z kim Pani najczęściej rozmawia?",
    "Czy jest coś, czego dawno Pani nie robiła, a chciałaby?",
    "Czy coś w domu wymaga naprawy albo pomocy?",
  ],
  m: [
    "Jak wygląda Pana zwykły dzień?",
    "Co ostatnio sprawiło Panu kłopot?",
    "Z kim Pan najczęściej rozmawia?",
    "Czy jest coś, czego dawno Pan nie robił, a chciałby?",
    "Czy coś w domu wymaga naprawy albo pomocy?",
  ],
  n: [
    "Jak wygląda zwykły dzień?",
    "Co ostatnio sprawiło kłopot?",
    "Kto najczęściej odwiedza albo dzwoni?",
    "Czy jest coś, co dawniej sprawiało radość, a teraz trudno to zrobić?",
    "Czy coś w domu wymaga naprawy albo pomocy?",
  ],
};

function openingQuestion(addressForm: string | null) {
  if (!addressForm) return ADDRESS_QUESTION;
  return `Dzień dobry, ${addressForm}! ${FALLBACK_QUESTIONS[genderOf(addressForm) ?? "n"][0]}`;
}

function nextFallbackQuestion(transcript: StoredInterviewTurn[], addressForm: string | null) {
  const asked = new Set(transcript.filter((t) => t.role === "assistant").map((t) => t.text));
  const list = FALLBACK_QUESTIONS[genderOf(addressForm) ?? "n"];
  return list.find((qn) => ![...asked].some((a) => a.endsWith(qn))) ?? null;
}

type Session = q.InterviewSessionRow;
type Result = { sessionId: string; result: InterviewResult };

async function closeWithSupport(
  session: Session,
  transcript: StoredInterviewTurn[],
  topic: SupportTopic,
  immediateDanger: boolean,
): Promise<Result> {
  // The crisis answer itself is never stored (§5.2); earlier everyday turns stay.
  await q.updateInterviewSession(session.id, { status: "support", transcript });
  return { sessionId: session.id, result: { status: "support", topic, immediateDanger } };
}

export async function interviewTurn(
  userId: string,
  body: { sessionId?: string; answer?: string },
): Promise<Result> {
  const profile = await getProfile(userId);

  let session: Session;
  if (!body.sessionId) {
    session = await q.createInterviewSession(userId, [
      { role: "assistant", text: openingQuestion(profile.addressForm) },
    ]);
    if (!body.answer) {
      return {
        sessionId: session.id,
        result: { status: "continue", question: session.transcript[0].text },
      };
    }
  } else {
    const found = await q.getInterviewSession(body.sessionId);
    if (!found || found.userId !== userId) throw notFound("Interview not found");
    session = found;
  }

  if (session.status === "support") throw conflict("Interview is closed", "session_closed");
  if (session.status === "done") {
    return { sessionId: session.id, result: session.suggestions as InterviewResult };
  }

  const answer = body.answer?.trim();
  const transcript = [...session.transcript];
  let addressForm = profile.addressForm;

  if (answer) {
    const hit = detectSeriousTopic(answer);
    if (hit) return closeWithSupport(session, transcript, hit.topic, hit.immediateDanger);
    transcript.push({ role: "user", text: answer });
  }

  const answers = transcript.filter((t) => t.role === "user").map((t) => t.text);
  if (!answer || answers.length >= MAX_ANSWERS) {
    return finish(session, transcript, addressForm, profile.firstName);
  }

  const turn = await tryStructured(
    {
      tier: "interview",
      system: INTERVIEW_TURN_SYSTEM,
      messages: [
        {
          role: "user",
          content: transcriptMessage(
            transcript,
            `Imię z profilu: ${profile.firstName || "nieznane"}. Odpowiedzi seniora: ${answers.length} z maksymalnie ${MAX_ANSWERS}.`,
          ),
        },
      ],
      schema: interviewTurnOutput,
      effort: "low",
      maxTokens: 2_000,
    },
    "interview turn",
  );

  if (turn?.support_topic) {
    transcript.pop();
    return closeWithSupport(session, transcript, turn.support_topic, turn.immediate_danger);
  }

  // The first answer to the opening question = how to address the senior (→ profiles.address_form).
  const askedAddress = session.transcript[0]?.text === ADDRESS_QUESTION;
  if (!addressForm && askedAddress && answers.length === 1) {
    const form = turn?.address_form?.trim() || guessAddressForm(answer);
    if (form) {
      addressForm = clip(form, 60);
      await updateProfile(userId, { addressForm });
    }
  }

  if (turn && turn.next_question === null) {
    return finish(session, transcript, addressForm, profile.firstName);
  }

  const modelQuestion = turn?.next_question
    ? clip(stripPhoneNumbers(turn.next_question), 300)
    : null;
  const question = modelQuestion || nextFallbackQuestion(transcript, addressForm);
  if (!question) return finish(session, transcript, addressForm, profile.firstName);

  transcript.push({ role: "assistant", text: question });
  await q.updateInterviewSession(session.id, { transcript });
  return { sessionId: session.id, result: { status: "continue", question } };
}

async function finish(
  session: Session,
  transcript: StoredInterviewTurn[],
  addressForm: string | null,
  firstName: string,
): Promise<Result> {
  const answers = transcript.filter((t) => t.role === "user").map((t) => t.text);
  const now = new Date();
  const [categories, events] = await Promise.all([
    q.categorySlugs(),
    q.upcomingEvents(now, new Date(now.getTime() + 14 * 24 * 3600 * 1000)),
  ]);
  const slugs = new Set(categories.map((c) => c.slug));

  const out = answers.length
    ? await tryStructured(
        {
          tier: "interview",
          system: INTERVIEW_FINISH_SYSTEM,
          messages: [
            {
              role: "user",
              content: transcriptMessage(
                transcript,
                [
                  `Imię z profilu: ${firstName || "nieznane"}. Forma zwracania się: ${addressForm ?? "nieznana"}.`,
                  `Kategorie (slug: nazwa): ${categories.map((c) => `${c.slug}: ${c.namePl}`).join("; ")}.`,
                  `Nadchodzące wydarzenia (id | kiedy | tytuł | miejsce | kategoria):\n${
                    events
                      .map(
                        (e) =>
                          `${e.id} | ${e.startsAt.toISOString()} | ${e.title} | ${e.placeName} | ${e.category}`,
                      )
                      .join("\n") || "brak"
                  }`,
                ].join("\n"),
              ),
            },
          ],
          schema: interviewFinishOutput,
          effort: "medium",
        },
        "interview finish",
      )
    : null;

  if (out?.support_topic) {
    return closeWithSupport(session, transcript, out.support_topic, out.immediate_danger);
  }

  let announcements = (out?.announcements ?? [])
    .map((a) => toSuggested(a, slugs))
    .filter((a) => a !== null)
    .slice(0, 3);
  // No model, or the model found nothing: keyword fallback. Still empty → UI shows category tiles.
  if (announcements.length === 0) {
    announcements = announcementsFromAnswers(answers).map((a) =>
      slugs.size && !slugs.has(a.categorySlug) ? { ...a, categorySlug: "inne" } : a,
    );
  }

  const eventIds = new Set(events.map((e) => e.id));
  const result: InterviewResult = {
    status: "done",
    addressForm: addressForm ?? (out?.address_form ? clip(out.address_form, 60) : null),
    announcements,
    eventMatches: [...new Set(out?.event_matches ?? [])]
      .filter((id) => eventIds.has(id))
      .slice(0, 2),
    eventProposal: out?.event_proposal
      ? {
          text: clip(stripPhoneNumbers(out.event_proposal.text), 300),
          category: out.event_proposal.category,
          canLead: out.event_proposal.can_lead,
        }
      : null,
  };
  await q.updateInterviewSession(session.id, { status: "done", transcript, suggestions: result });
  return { sessionId: session.id, result };
}
