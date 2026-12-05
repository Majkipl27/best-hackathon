/**
 * Brand constants and display-settings model (PROJECT.md §12).
 * Colours live in styles/tokens.css; this file only names them.
 *
 * Preset / Theme / FontScale / AgeRange mirror PROJECT.md §21 exactly.
 * TODO(UI): import them from lib/types.ts once Foundation lands it (C1).
 */

export type Preset = "mlody" | "standard" | "prosty";
export type Theme = "light" | "dark" | "contrast";
export type FontScale = 1 | 2 | 3;
export type AgeRange = "18-34" | "35-64" | "65+";

export const APP_NAME = "Pomożesz?";
export const CITY = "Gliwice";

export const PRESETS: readonly Preset[] = ["mlody", "standard", "prosty"];
export const THEMES: readonly Theme[] = ["light", "dark", "contrast"];
export const FONT_SCALES: readonly FontScale[] = [1, 2, 3];

/** Display settings that must be right on the very first paint. */
export interface DisplaySettings {
  preset: Preset;
  /** null = follow the system (prefers-contrast / prefers-color-scheme). */
  theme: Theme | null;
  fontScale: FontScale;
  voiceMode: boolean;
}

export const DEFAULT_DISPLAY: DisplaySettings = {
  preset: "standard",
  theme: null,
  fontScale: 1,
  voiceMode: false,
};

/** Cookie read by the inline script before paint (components/display/display-script.tsx). */
export const DISPLAY_COOKIE = "pz_display";
export const DISPLAY_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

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
export function isTheme(v: unknown): v is Theme {
  return typeof v === "string" && (THEMES as readonly string[]).includes(v);
}
export function isFontScale(v: unknown): v is FontScale {
  return v === 1 || v === 2 || v === 3;
}
