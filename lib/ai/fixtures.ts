import type { InterviewResult, SuggestedAnnouncement } from "@/lib/types";

/**
 * Fixture data for the AI routes. Used by the stubs (first commit) and later as the
 * no-key / timeout fallback, so the demo never depends on a live model call.
 */

export const FIXTURE_QUESTIONS = [
  "Dzień dobry! Jak mam się do Pani lub Pana zwracać? Po imieniu, czy na przykład „Pani Halino”?",
  "Jak wygląda Pani zwykły dzień?",
  "Co ostatnio sprawiło Pani kłopot?",
  "Z kim Pani najczęściej rozmawia?",
  "Czy jest coś, czego dawno Pani nie robiła, a chciałaby?",
] as const;

export const FIXTURE_ANNOUNCEMENTS: SuggestedAnnouncement[] = [
  {
    categorySlug: "zakupy",
    title: "Zakupy w czwartek rano",
    description: "Potrzebuję kogoś, kto pomoże przynieść cięższe zakupy z Biedronki na Sikornika.",
    whenText: "w czwartek rano",
    mode: ["in_person"],
    urgency: "normal",
    evidence: "siatki są dla mnie za ciężkie",
  },
  {
    categorySlug: "telefon-komputer",
    title: "Pomoc z telefonem",
    description: "Chcę nauczyć się wysyłać zdjęcia wnuczce przez telefon.",
    whenText: "w tym tygodniu, po południu",
    mode: ["in_person", "phone"],
    urgency: "normal",
    evidence: "wnuczka prosi o zdjęcia, a ja nie umiem ich wysłać",
  },
];

export const FIXTURE_DONE: Extract<InterviewResult, { status: "done" }> = {
  status: "done",
  addressForm: "Pani Halino",
  announcements: FIXTURE_ANNOUNCEMENTS,
  eventMatches: [],
  eventProposal: null,
};

export const FIXTURE_PARSE: { draft: SuggestedAnnouncement; followUp: string | null } = {
  draft: {
    categorySlug: "naprawy",
    title: "Naprawa kapiącego kranu",
    description: "W kuchni kapie kran. Potrzebuję kogoś, kto go dokręci albo wymieni uszczelkę.",
    whenText: "w tym tygodniu",
    mode: ["in_person"],
    urgency: "normal",
    evidence: "kapie mi kran w kuchni",
  },
  followUp: null,
};

export const FIXTURE_INTRO =
  "Dzień dobry, mam na imię Kuba i mieszkam niedaleko. Chętnie pomogę. Kiedy Pani pasuje?";
