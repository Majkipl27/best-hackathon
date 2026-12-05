import { describe, expect, it } from "vitest";

import {
  announcementsFromAnswers,
  draftFromText,
  guessAddressForm,
  guessWhen,
} from "../heuristics";
import { clip, stripPhoneNumbers } from "../sanitize";

describe("announcementsFromAnswers (no-key interview fallback)", () => {
  it("finds up to 3 categories in mention order, with the senior's words as evidence", () => {
    const out = announcementsFromAnswers([
      "Pani Halino",
      "Rano idę do sklepu, ale siatki są dla mnie za ciężkie. Potem oglądam telewizję.",
      "Wnuczka prosi o zdjęcia, a ja nie umiem ich wysłać z telefonu. Kran mi kapie w kuchni.",
      "Chętnie poszłabym na spacer do parku.",
    ]);
    expect(out.map((a) => a.categorySlug)).toEqual(["zakupy", "telefon-komputer", "naprawy"]);
    expect(out[0].evidence).toBe("Rano idę do sklepu, ale siatki są dla mnie za ciężkie.");
    expect(out[0].whenText).toBe("w tym tygodniu, rano");
  });

  it("returns nothing for small talk (→ category tiles)", () => {
    expect(announcementsFromAnswers(["Pani Halino", "Wszystko dobrze, dziękuję."])).toEqual([]);
  });
});

describe("draftFromText (no-key custom announcement)", () => {
  it("fills category, when, urgency and mode", () => {
    const { draft, followUp } = draftFromText(
      "Potrzebuję kogoś do pomocy z zakupami w czwartek rano, pilnie.",
    );
    expect(draft.categorySlug).toBe("zakupy");
    expect(draft.whenText).toBe("w czwartek rano");
    expect(draft.urgency).toBe("urgent");
    expect(draft.mode).toEqual(["in_person"]);
    expect(followUp).toBeNull();
  });

  it("asks one follow-up when nothing matches", () => {
    const { draft, followUp } = draftFromText("Mam taki problem.");
    expect(draft.categorySlug).toBe("inne");
    expect(followUp).not.toBeNull();
  });

  it("phone mode when asked by phone", () => {
    expect(draftFromText("Pomoc z pismem do ZUS przez telefon").draft.mode).toEqual(["phone"]);
  });
});

describe("guessAddressForm", () => {
  it.each([
    ["Proszę mówić Pani Halino.", "Pani Halino"],
    ["Panie Janie", "Panie Janie"],
    ["Halina", "Halina"],
    ["Po imieniu, Halina.", "Halina"],
    ["nie wiem, jak pani chce", null],
  ])("%s → %s", (answer, form) => {
    expect(guessAddressForm(answer)).toBe(form);
  });
});

describe("misc", () => {
  it("guessWhen", () => expect(guessWhen("jutro po południu")).toBe("jutro po południu"));
  it("strips phone numbers", () =>
    expect(stripPhoneNumbers("Proszę dzwonić 800 70 2222 albo +48 600 000 001.")).not.toMatch(
      /\d{3}/,
    ));
  it("clips on a word boundary", () =>
    expect(clip("Zakupy w czwartek rano", 20)).toBe("Zakupy w czwartek…"));
});
