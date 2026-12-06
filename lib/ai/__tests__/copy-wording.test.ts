import { describe, expect, it } from "vitest";

import { pl } from "@/lib/copy/pl";

import { hasSlashForms } from "../address";
import { fallbackQuestions } from "../fallback-questions";
import { closingQuestion } from "../interview-flow";

/**
 * Seniors often can't name what they need (the pitch): nothing they see or hear in the interview
 * and announcement flow asks „w czym pomóc”. It asks about difficulties and postponed things.
 */
const STYLES = ["pani", "pan", "ty", "unknown"] as const;
const FORMS = ["Pani Halino", "Panie Józefie", "Stanisława", null];

function texts(section: Record<string, unknown>): string[] {
  return Object.values(section).flatMap((v) => {
    if (typeof v === "string") return [v];
    if (typeof v === "function") {
      return STYLES.map((a) => {
        try {
          return String((v as (x: unknown) => unknown)(a));
        } catch {
          return "";
        }
      });
    }
    if (v && typeof v === "object") return texts(v as Record<string, unknown>);
    return [];
  });
}

const FLOW = [
  ...texts(pl.interview),
  ...texts(pl.announcement),
  ...texts(pl.support),
  ...texts(pl.voice),
  // Entry points to the interview in other sections (approved by Tomasz, 2026-12-06).
  pl.nav.tileTalkHint,
  pl.home.talkCtaHint,
  pl.home.customCta,
  pl.profile.asksForHelp,
  ...texts(pl.help),
  ...FORMS.flatMap((f) => [closingQuestion(f), ...fallbackQuestions(f)]),
];

describe("interview and announcement wording", () => {
  it("never asks „w czym pomóc” or what the senior needs", () => {
    const bad = FLOW.filter((t) =>
      /w czym (możemy |mogę )?pomóc|czego (Pani |Pan )?potrzebuje/i.test(t),
    );
    expect(bad).toEqual([]);
  });

  it("results title, hint and check note follow the address form, no slash forms", () => {
    expect(STYLES.map((a) => pl.interview.resultsTitleFor(a))).toEqual([
      "Ktoś z sąsiedztwa może Pani pomóc",
      "Ktoś z sąsiedztwa może Panu pomóc",
      "Ktoś z sąsiedztwa może Ci pomóc",
      "Ktoś z sąsiedztwa może pomóc",
    ]);
    expect(pl.interview.resultsHint).toContain("Opublikuj");
    expect(pl.interview.checkNoteFor("pani")).toBe(
      "Asystent stara się dobrze zrozumieć, ale może się pomylić. Warto sprawdzić, czy wszystko się zgadza, zanim Pani opublikuje.",
    );
    expect(pl.interview.checkNoteFor("unknown")).toMatch(/zanim ogłoszenie trafi do sąsiadów\.$/);
    for (const a of STYLES) {
      expect(hasSlashForms(pl.interview.resultsTitleFor(a))).toBe(false);
      expect(hasSlashForms(pl.interview.checkNoteFor(a))).toBe(false);
    }
  });
});
