/**
 * Brand constants (PROJECT.md §12). Colours live in styles/tokens.css; this
 * file only names them. The display switches themselves (cookie, <html>
 * attributes, profile) are Foundation's lib/preferences.
 */
import { PRESETS } from "@/lib/contracts/enums";
import type { AgeRange, FontScale, Preset } from "@/lib/types";

export const APP_NAME = "Pomożesz?";
export const CITY = "Gliwice";

/** §12.2: default preset per age range. Prosty is offered to 65+, not forced. */
export const PRESET_FOR_AGE: Record<AgeRange, Preset> = {
  "18-34": "mlody",
  "35-64": "standard",
  "65+": "standard",
};
/** Age ranges for which onboarding offers Prosty with a side-by-side preview. */
export const OFFER_PROSTY_FOR: readonly AgeRange[] = ["65+"];

/** Voice mode is on by default in Prosty (§12.4). */
export const VOICE_DEFAULT_FOR: Record<Preset, boolean> = {
  mlody: false,
  standard: false,
  prosty: true,
};

/** Font switch → multiplier on top of the preset's base size. */
export const FONT_MULTIPLIER: Record<FontScale, number> = { 1: 1, 2: 1.25, 3: 1.5 };

/** Number of category colour pairs in tokens.css (--cat-N-fg / --cat-N-bg). */
export const CATEGORY_COLOUR_COUNT = 12;

/** Colour slot (1–12) for a help category id; stable across screens. */
export function categoryColourSlot(categoryId: number): number {
  const n = Math.abs(Math.trunc(categoryId)) - 1;
  return (((n % CATEGORY_COLOUR_COUNT) + CATEGORY_COLOUR_COUNT) % CATEGORY_COLOUR_COUNT) + 1;
}

export function isPreset(v: unknown): v is Preset {
  return typeof v === "string" && (PRESETS as readonly string[]).includes(v);
}
