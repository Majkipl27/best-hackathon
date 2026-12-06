import { describe, expect, it } from "vitest";

import type { SuggestedAnnouncement } from "@/lib/types";

import { addressHint, addressStyle, hasSlashForms } from "../address";
import { nextFallbackQuestion, openingQuestion } from "../fallback-questions";
import { guessAddressForm } from "../heuristics";
import { dropOverlapping } from "../sanitize";

describe("address form → forms (real-model run 2026-12-05: „Po imieniu” got „Pani” questions)", () => {
  it.each([
    ["Pani Halino", "pani"],
    ["Panie Józefie", "pan"],
    ["Stanisława", "ty"],
    ["Stasiu", "ty"],
    [null, "unknown"],
  ])("%s → %s", (form, style) => {
    expect(addressStyle(form)).toBe(style);
  });

  it("first-name basis: informal questions, never „Pani”/„Pan”", () => {
    const form = guessAddressForm("Po imieniu, Stanisława.");
    expect(form).toBe("Stanisława");
    expect(openingQuestion(form)).toBe("Dzień dobry, Stanisława! Jak wygląda Twój zwykły dzień?");
    const next = nextFallbackQuestion([{ role: "assistant", text: openingQuestion(form) }], form);
    expect(next).toBe("Co ostatnio sprawiło Ci kłopot?");
    expect(addressHint(form)).toMatch(/never „Pani”\/„Pan”/);
  });

  it("formal and unknown forms", () => {
    expect(openingQuestion("Pani Halino")).toMatch(/Pani zwykły dzień/);
    expect(openingQuestion("Panie Józefie")).toMatch(/Pana zwykły dzień/);
    expect(openingQuestion(null)).toMatch(/Jak mam się do Pani lub Pana zwracać/);
  });
});

describe("slash and bracket forms", () => {
  it.each([
    ["Jakiego rodzaju pomocy Pan/Pani potrzebuje i kiedy?", true],
    ["Czy Pani/Pan chce…", true],
    ["Dziękuję, że Pan o tym powiedział(a).", true],
    ["Co dokładnie sprawia trudność i kiedy byłoby dobrze?", false],
    ["Jak wygląda Pani zwykły dzień?", false],
  ])("%s → %s", (text, flagged) => {
    expect(hasSlashForms(text)).toBe(flagged);
  });
});

const card = (categorySlug: string, title: string, evidence: string): SuggestedAnnouncement => ({
  categorySlug,
  title,
  description: "",
  whenText: "w tym tygodniu",
  mode: ["in_person"],
  urgency: "normal",
  evidence,
});

describe("one need = one card (real-model run 2026-12-05)", () => {
  it("Stanisława: doctor's visit and the ride to it → one card", () => {
    const out = dropOverlapping([
      card(
        "lekarz",
        "Towarzystwo w drodze do okulisty",
        "W przyszłym tygodniu mam wizytę u okulisty",
      ),
      card("transport", "Podwiezienie do lekarza", "Autobusem sama się boję jechać"),
    ]);
    expect(out.map((c) => c.categorySlug)).toEqual(["lekarz"]);
  });

  it("Krystyna: two book-talk cards → one", () => {
    const out = dropOverlapping([
      card("spacer", "Rozmowa o książkach", "Chętnie bym o książkach z kimś porozmawiała"),
      card(
        "rozmowa-telefoniczna",
        "Rozmowa o książkach przez telefon",
        "Chętnie bym o książkach z kimś porozmawiała",
      ),
    ]);
    expect(out).toHaveLength(1);
  });

  it("different needs stay separate (Halina's demo)", () => {
    const out = dropOverlapping([
      card(
        "telefon-komputer",
        "Pomoc w ustawieniu rozmów wideo z wnukiem",
        "Wnuk jest w Anglii, a ja nie umiem na tym telefonie zrobić z nim rozmowy wideo…",
      ),
      card("zakupy", "Pomoc z cięższymi zakupami", "No i zakupy, woda jest ciężka."),
      card("transport", "Podwiezienie na cmentarz", "Chciałabym pojechać na cmentarz do męża"),
    ]);
    expect(out).toHaveLength(3);
  });
});
