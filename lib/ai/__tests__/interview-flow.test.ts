import { describe, expect, it } from "vitest";

import type { StoredInterviewTurn } from "@/db/schema";

import { hasSlashForms } from "../address";
import { announcementsFromAnswers } from "../heuristics";
import {
  closingQuestion,
  isClosingQuestion,
  isRepeatedQuestion,
  MAX_ANSWERS,
  MAX_CLOSING,
  nextStep,
  saysNoMore,
  shouldFinishBeforeModel,
} from "../interview-flow";
import { ADDRESS_QUESTION } from "../prompts";
import { DEMO_LINES } from "../test-sentences";

const A = (text: string): StoredInterviewTurn => ({ role: "assistant", text });
const U = (text: string): StoredInterviewTurn => ({ role: "user", text });
const PANI = "Pani Halino";

/** No model: what the app asks next (modelDone false, no model question). */
const noKey = (transcript: StoredInterviewTurn[], addressForm: string | null = PANI) =>
  nextStep({ transcript, addressForm, modelDone: false, modelQuestion: null });

describe("closing question", () => {
  it("asks about difficulties and postponed things in the address form, two sentences", () => {
    expect(closingQuestion("Pani Halino")).toBe(
      "Czy jest jeszcze coś, co sprawia Pani trudność albo co odkłada Pani na później? Na przykład naprawa w domu, zakupy albo sprawa w urzędzie.",
    );
    expect(closingQuestion("Panie Józefie")).toBe(
      "Czy jest jeszcze coś, co sprawia Panu trudność albo co odkłada Pan na później? Na przykład naprawa w domu, zakupy albo sprawa w urzędzie.",
    );
    expect(closingQuestion("Stanisława")).toBe(
      "Czy jest jeszcze coś, co sprawia Ci trudność albo co odkładasz na później? Na przykład naprawa w domu, zakupy albo sprawa w urzędzie.",
    );
    expect(closingQuestion(null)).toBe(
      "Czy jest jeszcze coś, co sprawia trudność albo co czeka na później? Na przykład naprawa w domu, zakupy albo sprawa w urzędzie.",
    );
  });

  it("is recognised in every form and never says „w czym pomóc” or a slash form", () => {
    for (const form of [PANI, "Panie Józefie", "Stanisława", null]) {
      const q = closingQuestion(form);
      expect(isClosingQuestion(q)).toBe(true);
      expect(q).not.toMatch(/w czym|potrzeb/i);
      expect(hasSlashForms(q)).toBe(false);
    }
    expect(isClosingQuestion("Czy jest coś, co lubi Pani robić?")).toBe(false);
  });
});

describe("saysNoMore", () => {
  it.each([
    "Nie, to wszystko, dziękuję.",
    "Nie.",
    "Nie, dziękuję",
    "To wszystko.",
    "Chyba nie.",
    "Nic więcej, dziękuję.",
    "Na razie nie.",
    "Już nic.",
    "Raczej nic.",
    "Nic nie odkładam.",
  ])("„%s” → finish", (answer) => expect(saysNoMore(answer)).toBe(true));

  it.each([
    "Tak.",
    "Tak, jeszcze kran mi cieknie.",
    "Nie, ale zakupy by się przydały.",
    "Nie umiem wysłać zdjęcia wnuczce.",
    "Jeszcze pismo z ZUS-u.",
    "",
  ])("„%s” → keep going", (answer) => expect(saysNoMore(answer)).toBe(false));
});

describe("shouldFinishBeforeModel", () => {
  it("finishes on „nie, to wszystko” right after the closing question", () => {
    const t = [
      A(ADDRESS_QUESTION),
      U("Pani Halino."),
      A(closingQuestion(PANI)),
      U("Nie, to wszystko, dziękuję."),
    ];
    expect(shouldFinishBeforeModel(t)).toBe(true);
  });

  it("a „nie” to any other question does not finish", () => {
    const t = [
      A(ADDRESS_QUESTION),
      U("Pani Halino."),
      A("Czy ktoś ma przyjść do domu?"),
      U("Nie."),
    ];
    expect(shouldFinishBeforeModel(t)).toBe(false);
  });

  it("a new need after the closing question keeps going", () => {
    const t = [A(closingQuestion(PANI)), U("Tak, kran mi cieknie w kuchni.")];
    expect(shouldFinishBeforeModel(t)).toBe(false);
  });

  it(`caps the interview at ${MAX_ANSWERS} answers`, () => {
    const t: StoredInterviewTurn[] = [];
    for (let i = 0; i < MAX_ANSWERS; i++) t.push(A(`Pytanie ${i}?`), U(`Odpowiedź ${i}.`));
    expect(shouldFinishBeforeModel(t)).toBe(true);
    expect(shouldFinishBeforeModel(t.slice(0, -2))).toBe(false);
  });
});

describe("nextStep with the model", () => {
  const base = [
    A(ADDRESS_QUESTION),
    U("Pani Halino."),
    A("Jak wygląda Pani zwykły dzień?"),
    U(DEMO_LINES.day),
  ];

  it("asks the model's follow-up", () => {
    const step = nextStep({
      transcript: base,
      addressForm: PANI,
      modelDone: false,
      modelQuestion: "Na kiedy przydałaby się pomoc z zakupami?",
    });
    expect(step).toEqual({ kind: "ask", question: "Na kiedy przydałaby się pomoc z zakupami?" });
  });

  it("model says the need is complete → the app's closing question", () => {
    const step = nextStep({
      transcript: base,
      addressForm: PANI,
      modelDone: true,
      modelQuestion: null,
    });
    expect(step).toEqual({ kind: "ask", question: closingQuestion(PANI) });
  });

  it("model asks „anything else?” in its own words → the app's fixed wording", () => {
    const step = nextStep({
      transcript: base,
      addressForm: PANI,
      modelDone: false,
      modelQuestion: closingQuestion(PANI),
    });
    expect(step).toEqual({ kind: "ask", question: closingQuestion(PANI) });
  });

  it("a repeated question is replaced (here by the closing question, the need is named)", () => {
    const step = nextStep({
      transcript: base,
      addressForm: PANI,
      modelDone: false,
      modelQuestion: "Jak wygląda Pani zwykły dzień?",
    });
    expect(step).toEqual({ kind: "ask", question: closingQuestion(PANI) });
  });

  it(`stops asking the closing question after ${MAX_CLOSING} times`, () => {
    const t = [...base];
    for (let i = 0; i < MAX_CLOSING; i++)
      t.push(A(closingQuestion(PANI)), U("Tak, jeszcze zakupy."));
    expect(
      nextStep({ transcript: t, addressForm: PANI, modelDone: true, modelQuestion: null }),
    ).toEqual({
      kind: "finish",
    });
  });
});

describe("isRepeatedQuestion", () => {
  const t = [
    A("Jak wygląda Pani zwykły dzień?"),
    U("Spokojnie."),
    A("Na kiedy potrzebna jest pomoc z zakupami?"),
  ];
  it.each([
    ["Jak wygląda Pani zwykły dzień?", true],
    ["Na kiedy potrzebna jest pomoc z zakupami?", true],
    ["Czy ktoś ma przyjść do domu, czy wystarczy telefon?", false],
  ])("„%s” → %s", (q, want) => expect(isRepeatedQuestion(q, t)).toBe(want));
});

describe("Halina's demo without a key", () => {
  it("address → day question → closing question → „Nie, to wszystko” → the two cards", () => {
    const t: StoredInterviewTurn[] = [A(ADDRESS_QUESTION), U(DEMO_LINES.address)];
    const q1 = noKey(t);
    expect(q1).toEqual({ kind: "ask", question: "Jak wygląda Pani zwykły dzień?" });
    t.push(A("Jak wygląda Pani zwykły dzień?"), U(DEMO_LINES.day));
    expect(noKey(t)).toEqual({ kind: "ask", question: closingQuestion(PANI) });
    t.push(A(closingQuestion(PANI)), U(DEMO_LINES.noMore));
    expect(shouldFinishBeforeModel(t)).toBe(true);
    const answers = t.filter((x) => x.role === "user").map((x) => x.text);
    expect(announcementsFromAnswers(answers).map((c) => c.title)).toEqual([
      "Pomoc w ustawieniu rozmów wideo z wnukiem",
      "Pomoc z cięższymi zakupami",
    ]);
  });

  it("„tak” plus a second need → the closing question again, then a new card", () => {
    const t = [
      A(ADDRESS_QUESTION),
      U(DEMO_LINES.address),
      A("Jak wygląda Pani zwykły dzień?"),
      U("Rano idę do sklepu, ale siatki są ciężkie."),
      A(closingQuestion(PANI)),
      U("Tak, przyszło pismo z ZUS-u i nie rozumiem go."),
    ];
    expect(shouldFinishBeforeModel(t)).toBe(false);
    expect(noKey(t)).toEqual({ kind: "ask", question: closingQuestion(PANI) });
    const answers = t.filter((x) => x.role === "user").map((x) => x.text);
    expect(announcementsFromAnswers(answers).map((c) => c.categorySlug)).toEqual([
      "zakupy",
      "urzedy",
    ]);
  });

  it("„tak” without saying what → the next fixed question", () => {
    const t = [A(ADDRESS_QUESTION), U(DEMO_LINES.address), A(closingQuestion(PANI)), U("Tak.")];
    expect(noKey(t)).toEqual({ kind: "ask", question: "Jak wygląda Pani zwykły dzień?" });
  });

  it("every fixed question used and nothing named: closing question once, then finish", () => {
    const t: StoredInterviewTurn[] = [A(ADDRESS_QUESTION), U(DEMO_LINES.address)];
    for (let i = 0; i < 5; i++) {
      const step = noKey(t);
      if (step.kind !== "ask") throw new Error("expected a question");
      t.push(A(step.question), U("Wszystko w porządku."));
    }
    expect(noKey(t)).toEqual({ kind: "ask", question: closingQuestion(PANI) });
    t.push(A(closingQuestion(PANI)), U("Tak, może."));
    expect(noKey(t)).toEqual({ kind: "finish" });
  });
});
