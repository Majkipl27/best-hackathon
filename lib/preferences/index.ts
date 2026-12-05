import { FONT_SCALES, PRESETS, THEMES } from "../contracts/enums";
import type { FontScale, Preset, Theme } from "../types";

/**
 * Display preferences = the three switches on <html> (PROJECT.md §12.1):
 *   <html data-preset="mlody|standard|prosty" data-theme="light|dark|contrast" data-font="1|2|3">
 * Stored on the profile (when signed in) and in the `pz_prefs` cookie, so the first paint is right.
 */
export type Preferences = { preset: Preset; theme: Theme; fontScale: FontScale };

export const PREFS_COOKIE = "pz_prefs";
export const DEFAULT_PREFERENCES: Preferences = {
  preset: "standard",
  theme: "light",
  fontScale: 1,
};

/** Cookie value format: "standard.light.1" (no JSON, no encoding issues). */
export function serializePreferences(p: Preferences): string {
  return `${p.preset}.${p.theme}.${p.fontScale}`;
}

export function parsePreferences(value: string | undefined | null): Preferences | null {
  if (!value) return null;
  const [preset, theme, font] = value.split(".");
  const fontScale = Number(font);
  if (
    !(PRESETS as readonly string[]).includes(preset) ||
    !(THEMES as readonly string[]).includes(theme) ||
    !(FONT_SCALES as readonly number[]).includes(fontScale)
  ) {
    return null;
  }
  return { preset: preset as Preset, theme: theme as Theme, fontScale: fontScale as FontScale };
}

/**
 * Runs in <head> before the first paint: applies the cookie, or falls back to the system
 * light/dark/contrast setting. Keep it tiny and dependency-free.
 */
export const PREFERENCES_SCRIPT = `(function(){try{
var d=document.documentElement,m=document.cookie.match(/(?:^|; )${PREFS_COOKIE}=([^;]+)/);
var v=m?decodeURIComponent(m[1]).split("."):null;
if(v&&v.length===3){d.dataset.preset=v[0];d.dataset.theme=v[1];d.dataset.font=v[2];return;}
if(matchMedia("(prefers-contrast: more)").matches)d.dataset.theme="contrast";
else if(matchMedia("(prefers-color-scheme: dark)").matches)d.dataset.theme="dark";
}catch(e){}})();`;
