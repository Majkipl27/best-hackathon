import { describe, expect, it } from "vitest";

import { announcementsFromAnswers, draftFromText, guessAddressForm } from "../heuristics";
import { detectSeriousTopic } from "../safety";

/**
 * The live demo runs without an API key (pitch/script.md, demo steps 2–4), so the no-key
 * fallback must turn Halina's exact lines into the cards the pitch talks about.
 */
const ADDRESS = "Pani Halino.";
const DAY =
  "Wnuk jest w Anglii, a ja nie umiem na tym telefonie do niego dzwonić… No i zakupy, woda jest ciężka.";

describe("demo script without a key", () => {
  it("opening answer → address form, no card, no support screen", () => {
    expect(guessAddressForm(ADDRESS)).toBe("Pani Halino");
    expect(detectSeriousTopic(DAY)).toBeNull();
  });

  it("everyday answer → video-call card first, heavy shopping second", () => {
    const cards = announcementsFromAnswers([ADDRESS, DAY]);
    expect(cards.map((c) => [c.categorySlug, c.title])).toEqual([
      ["telefon-komputer", "Pomoc w ustawieniu rozmów wideo z wnukiem"],
      ["zakupy", "Pomoc z cięższymi zakupami"],
    ]);
    expect(cards[0].evidence).toBe(
      "Wnuk jest w Anglii, a ja nie umiem na tym telefonie do niego dzwonić…",
    );
    expect(cards[1].evidence).toBe("No i zakupy, woda jest ciężka.");
  });

  it.each([
    ["Chciałabym rozmawiać z wnuczką przez wideo.", "Pomoc w ustawieniu rozmów wideo z wnuczką"],
    ["Nie umiem zadzwonić do córki na kamerce.", "Pomoc w ustawieniu rozmów wideo z córką"],
    ["Potrzebuję pomocy z rozmowami wideo.", "Pomoc w ustawieniu rozmów wideo z rodziną"],
  ])("custom announcement: %s", (text, title) => {
    expect(draftFromText(text).draft).toMatchObject({ categorySlug: "telefon-komputer", title });
  });

  it("other phone trouble keeps the general phone card", () => {
    expect(draftFromText("Telefon mi się ciągle zawiesza.").draft.title).toBe("Pomoc z telefonem");
  });
});
