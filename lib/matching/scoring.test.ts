import { describe, expect, it } from "vitest";

import {
  announcementSlots,
  cosine,
  formatDistance,
  scoreEventMatch,
  scoreMatch,
  templateEventText,
  templateReasonText,
  timeScore,
  type ScoreAnnouncement,
  type ScoreEvent,
  type ScoreVolunteer,
} from "./scoring";

const TELEFON = 4;
const ZAKUPY = 1;

const ann = (o: Partial<ScoreAnnouncement> = {}): ScoreAnnouncement => ({
  id: "a1",
  seniorId: "halina",
  seniorFirstName: "Halina",
  categoryId: TELEFON,
  categoryName: "Telefon i komputer",
  mode: ["in_person"],
  urgency: "normal",
  whenText: "w tym tygodniu przed południem",
  startsAt: null,
  embedding: null,
  ...o,
});

const vol = (o: Partial<ScoreVolunteer> = {}): ScoreVolunteer => ({
  id: "kuba",
  categoryIds: [TELEFON],
  availability: { morning: true, afternoon: false, evening: false, weekend: false },
  maxDistanceKm: 4,
  acceptsPhoneHelp: false,
  history: [],
  ...o,
});

describe("scoreMatch (§9)", () => {
  it("scores the textbook case: category, 600 m, free mornings", () => {
    const s = scoreMatch(ann(), vol(), 0.6)!;
    // 0.4*1 + 0.3*(1 - 0.6/4) + 0.15*1 + 0.15*0
    expect(s.score).toBeCloseTo(0.4 + 0.3 * 0.85 + 0.15, 3);
    expect(s.reasons).toEqual(["600 m od ciebie", "masz wolne przedpołudnia"]);
  });

  it("skips a category the volunteer neither chose nor helped with", () => {
    expect(scoreMatch(ann({ categoryId: ZAKUPY }), vol(), 0.6)).toBeNull();
  });

  it("uses 0.6 for a category known from history, with a reason", () => {
    const v = vol({
      categoryIds: [],
      history: [{ categoryId: TELEFON, seniorId: "x", embedding: null }],
    });
    const s = scoreMatch(ann(), v, 0.6)!;
    expect(s.parts.cat).toBe(0.6);
    expect(s.reasons).toContain("znasz temat: telefon i komputer");
  });

  it("browse mode lists other categories with a low category score", () => {
    const s = scoreMatch(ann({ categoryId: ZAKUPY }), vol(), 0.6, { browse: true })!;
    expect(s.parts.cat).toBe(0.3);
  });

  it("skips in-person help out of range", () => {
    expect(scoreMatch(ann(), vol(), 4)).toBeNull();
    expect(scoreMatch(ann(), vol(), 10)).toBeNull();
  });

  it("phone help ignores distance when the volunteer helps by phone", () => {
    const s = scoreMatch(ann({ mode: ["phone"] }), vol({ acceptsPhoneHelp: true }), 25)!;
    expect(s.parts.place).toBe(1);
    expect(s.reasons[0]).toBe("wystarczy rozmowa przez telefon");
  });

  it("skips phone-only help for someone who doesn't help by phone", () => {
    expect(scoreMatch(ann({ mode: ["phone"] }), vol(), 0.5)).toBeNull();
  });

  it("adds same_senior and urgency bonuses", () => {
    const v = vol({ history: [{ categoryId: ZAKUPY, seniorId: "halina", embedding: null }] });
    const base = scoreMatch(ann(), vol(), 1)!.score;
    const s = scoreMatch(ann({ urgency: "urgent" }), v, 1)!;
    expect(s.score).toBeCloseTo(base + 0.15 + 0.2, 3);
    expect(s.reasons).toEqual(expect.arrayContaining(["Halina już cię zna", "to pilne"]));
  });

  it("history_score = max cosine with completed announcements", () => {
    const v = vol({
      history: [
        { categoryId: ZAKUPY, seniorId: "x", embedding: [1, 0, 0] },
        { categoryId: ZAKUPY, seniorId: "y", embedding: [0.6, 0.8, 0] },
      ],
    });
    const s = scoreMatch(ann({ embedding: [0, 1, 0] }), v, 1)!;
    expect(s.parts.history).toBeCloseTo(0.8, 5);
  });

  it("a closer volunteer outranks a farther one", () => {
    expect(scoreMatch(ann(), vol(), 0.5)!.score).toBeGreaterThan(
      scoreMatch(ann(), vol(), 3)!.score,
    );
  });
});

describe("time", () => {
  it("reads parts of day from Polish when-text", () => {
    expect(announcementSlots(null, "jutro rano")).toEqual(["morning"]);
    expect(announcementSlots(null, "w czwartek po południu")).toEqual(["afternoon"]);
    expect(announcementSlots(null, "w sobotę wieczorem")).toEqual(["evening", "weekend"]);
    expect(announcementSlots(null, "kiedy pasuje")).toEqual([]);
  });

  it("uses startsAt in Warsaw time", () => {
    // Thursday 2026-12-10 09:30 in Warsaw = 08:30 UTC
    expect(announcementSlots(new Date("2026-12-10T08:30:00Z"), "")).toEqual(["morning"]);
    // Saturday 2026-12-12 18:00 in Warsaw
    expect(announcementSlots(new Date("2026-12-12T17:00:00Z"), "")).toEqual(["weekend", "evening"]);
  });

  it("scores 1 / 0 / 0.5", () => {
    const av = { morning: true, afternoon: false, evening: false, weekend: false };
    expect(timeScore(av, null, "rano").score).toBe(1);
    expect(timeScore(av, null, "po południu").score).toBe(0);
    expect(timeScore(av, null, "").score).toBe(0.5);
    expect(timeScore(av, null, "w sobotę rano").score).toBe(0);
  });
});

describe("helpers", () => {
  it("formats distances", () => {
    expect(formatDistance(0.04)).toBe("100 m");
    expect(formatDistance(0.63)).toBe("600 m");
    expect(formatDistance(1.24)).toBe("1,2 km");
  });

  it("cosine", () => {
    expect(cosine([1, 0], [1, 0])).toBe(1);
    expect(cosine([1, 0], [0, 1])).toBe(0);
    expect(cosine([], [])).toBe(0);
  });

  it("template sentence", () => {
    expect(
      templateReasonText("Halina", "Pomoc z telefonem", [
        "600 m od ciebie",
        "masz wolne przedpołudnia",
      ]),
    ).toBe("Halina prosi o pomoc: „Pomoc z telefonem”. 600 m od ciebie, masz wolne przedpołudnia.");
  });
});

describe("scoreEventMatch (§9 event invitations)", () => {
  // Wednesday 2026-12-09 10:00 in Warsaw
  const ev = (o: Partial<ScoreEvent> = {}): ScoreEvent => ({
    id: "e1",
    orgName: "Biblioteka Miejska",
    startsAt: new Date("2026-12-09T09:00:00Z"),
    helpersMissing: 2,
    pastHelperIds: [],
    embedding: null,
    ...o,
  });
  const none = { history: [], wantsEvents: false };

  it("invites a past helper of the same organization who is free then", () => {
    const s = scoreEventMatch(ev({ pastHelperIds: ["kuba"] }), vol(), 0.6, none)!;
    expect(s.parts.cat).toBe(1);
    expect(s.reasons).toEqual([
      "600 m od ciebie",
      "znasz to miejsce: Biblioteka Miejska",
      "masz wolne przedpołudnia",
      "brakuje jeszcze 2 osób",
    ]);
  });

  it("skips volunteers busy at that time", () => {
    const evening = ev({ pastHelperIds: ["kuba"], startsAt: new Date("2026-12-09T17:00:00Z") });
    expect(scoreEventMatch(evening, vol(), 0.6, none)).toBeNull();
  });

  it("skips strangers with no link to the org, no wish and nothing similar", () => {
    expect(scoreEventMatch(ev(), vol(), 0.6, none)).toBeNull();
  });

  it("takes volunteers who chose event help, lower than past helpers", () => {
    const wants = scoreEventMatch(ev(), vol(), 0.6, { history: [], wantsEvents: true })!;
    const past = scoreEventMatch(ev({ pastHelperIds: ["kuba"] }), vol(), 0.6, none)!;
    expect(wants.score).toBeLessThan(past.score);
  });

  it("takes a similar past help (embedding)", () => {
    const s = scoreEventMatch(ev({ embedding: [1, 0] }), vol(), 0.6, {
      history: [[0.9, 0.1]],
      wantsEvents: false,
    })!;
    expect(s.reasons).toContain("podobne do twojej wcześniejszej pomocy");
  });

  it("skips venues out of range", () => {
    expect(scoreEventMatch(ev({ pastHelperIds: ["kuba"] }), vol(), 5, none)).toBeNull();
  });

  it("template sentence with Polish date", () => {
    expect(
      templateEventText("Bingo", "Biblioteka Miejska", new Date("2026-12-09T16:00:00Z"), [
        "brakuje jeszcze 1 osoby",
      ]),
    ).toBe(
      "„Bingo” (Biblioteka Miejska), środa, 9 grudnia 17:00. Przyda się pomoc. Brakuje jeszcze 1 osoby.",
    );
  });
});
