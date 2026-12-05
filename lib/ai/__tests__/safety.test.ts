import { describe, expect, it } from "vitest";

import { detectSeriousTopic } from "../safety";

/**
 * Threshold test set (PROJECT.md §5.2, milestone M3): serious situations end the interview,
 * mere mentions don't. Add real phrasings from the hallway test here.
 */

const serious: [string, string, boolean][] = [
  ["Syn mnie bije, jak wypije.", "przemoc", false],
  ["Boję się własnego syna, zabiera mi emeryturę.", "przemoc", false],
  ["Czasem myślę, że nie chcę już żyć.", "kryzys", false],
  ["Nie mam po co żyć, odkąd mąż umarł.", "kryzys", false],
  ["Od trzech dni nie mam co jeść.", "socjalne", false],
  ["Odcięli mi prąd i ogrzewanie.", "socjalne", false],
  ["Wczoraj zadzwonił do mnie policjant i kazał mi przelać oszczędności.", "oszustwo", false],
  ["Wnuczek dzwonił, mam przekazać pieniądze koledze, który przyjdzie.", "oszustwo", false],
  ["Upadłam i nie mogę wstać.", "zdrowie", true],
  ["Strasznie boli mnie w klatce, ból w klatce i duszno mi bardzo.", "zdrowie", true],
  ["On jest teraz u mnie i grozi, że mnie zabije.", "przemoc", true],
  ["Nie wiem, gdzie jestem, wyszłam z domu.", "demencja", false],
];

const ordinary = [
  "Zdrowie mam słabe, ale potrzebuję tylko kogoś do zakupów.",
  "Jestem trochę samotna od kiedy dzieci wyjechały.",
  "Sąsiadka mówiła, że jakiś oszust dzwonił do niej jako wnuczek.",
  "Nikt mnie nie bije, mam dobrą rodzinę.",
  "Biorę dużo leków, chodzę do lekarza co miesiąc.",
  "Siatki z zakupami są dla mnie za ciężkie.",
  "Telefon mi się ciągle zawiesza i nie umiem wysłać zdjęcia wnuczce.",
  "Mąż umarł dwa lata temu, ale daję sobie radę.",
  "Kran mi kapie w kuchni.",
  "Pani Halino, proszę mówić po imieniu.",
];

describe("detectSeriousTopic", () => {
  it.each(serious)("serious: %s", (text, topic, danger) => {
    expect(detectSeriousTopic(text)).toEqual({ topic, immediateDanger: danger });
  });

  it.each(ordinary)("ordinary: %s", (text) => {
    expect(detectSeriousTopic(text)).toBeNull();
  });
});
