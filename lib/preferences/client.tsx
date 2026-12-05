"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import type { FontScale, Preset, Profile, Theme } from "../types";

import {
  DEFAULT_PREFERENCES,
  PREFS_COOKIE,
  parsePreferences,
  serializePreferences,
  type Preferences,
} from "./index";

/**
 * Client side of the display switches. The PreferencesProvider is mounted in the root layout.
 *
 *   const { preset, setPreset } = usePreferences();
 *   const preset = usePreset(); // e.g. to pick the Prosty home layout
 *
 * A setter updates <html data-*>, the cookie and (if onChange is set by the shell) the profile.
 */
type Ctx = Preferences & {
  setPreset: (p: Preset) => void;
  setTheme: (t: Theme) => void;
  setFontScale: (f: FontScale) => void;
  /** Apply what the signed-in profile says (after login or on first load). */
  applyProfile: (p: Pick<Profile, "preset" | "theme" | "fontScale">) => void;
};

const PreferencesContext = createContext<Ctx | null>(null);

function readHtml(): Preferences {
  if (typeof document === "undefined") return DEFAULT_PREFERENCES;
  const d = document.documentElement.dataset;
  return (
    parsePreferences(`${d.preset}.${d.theme}.${d.font}`) ??
    parsePreferences(document.cookie.match(new RegExp(`(?:^|; )${PREFS_COOKIE}=([^;]+)`))?.[1]) ??
    DEFAULT_PREFERENCES
  );
}

function write(p: Preferences) {
  const d = document.documentElement.dataset;
  d.preset = p.preset;
  d.theme = p.theme;
  d.font = String(p.fontScale);
  document.cookie = `${PREFS_COOKIE}=${serializePreferences(p)}; path=/; max-age=31536000; samesite=lax`;
}

export function PreferencesProvider({
  children,
  onChange,
}: {
  children: React.ReactNode;
  /** Called after a user-made change, e.g. to PATCH /api/me. */
  onChange?: (p: Preferences) => void;
}) {
  const [prefs, setPrefs] = useState<Preferences>(DEFAULT_PREFERENCES);
  const current = useRef(prefs);

  // The head script already set <html data-*>; sync React state with it after hydration.
  useEffect(() => {
    current.current = readHtml();
    setPrefs(current.current);
  }, []);

  const update = useCallback(
    (patch: Partial<Preferences>, notify: boolean) => {
      const prev = current.current;
      const next = { ...prev, ...patch };
      if (serializePreferences(next) === serializePreferences(prev) && !notify) return;
      current.current = next;
      setPrefs(next);
      write(next);
      if (notify) onChange?.(next);
    },
    [onChange],
  );

  // Setters are stable (they don't change with prefs), so effects may depend on them.
  const actions = useMemo(
    () => ({
      setPreset: (preset: Preset) => update({ preset }, true),
      setTheme: (theme: Theme) => update({ theme }, true),
      setFontScale: (fontScale: FontScale) => update({ fontScale }, true),
      applyProfile: (p: Pick<Profile, "preset" | "theme" | "fontScale">) =>
        update({ preset: p.preset, theme: p.theme, fontScale: p.fontScale }, false),
    }),
    [update],
  );
  const value = useMemo<Ctx>(() => ({ ...prefs, ...actions }), [prefs, actions]);

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): Ctx {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error("usePreferences() needs <PreferencesProvider> (app/layout.tsx)");
  return ctx;
}

export function usePreset(): Preset {
  return usePreferences().preset;
}
