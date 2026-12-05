"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { DisplaySettings, FontScale, Preset, Theme } from "@/lib/brand";
import { track } from "@/lib/analytics";
import {
  getDisplaySnapshot,
  getServerDisplaySnapshot,
  resolveTheme,
  saveDisplaySettings,
  subscribeDisplay,
} from "./display-store";

type Where = "onboarding" | "settings" | "design_system";

/**
 * Current display settings and setters. Server render and hydration use the
 * defaults, then the real (cookie) values; the <html> attributes are already
 * right from the inline script, so only preset-specific layouts re-render.
 */
export function useDisplaySettings() {
  const settings = useSyncExternalStore(
    subscribeDisplay,
    getDisplaySnapshot,
    getServerDisplaySnapshot,
  );

  const update = useCallback((patch: Partial<DisplaySettings>) => {
    saveDisplaySettings({ ...getDisplaySnapshot(), ...patch });
  }, []);

  const setPreset = useCallback((preset: Preset, where: Where = "settings") => {
    const from = getDisplaySnapshot().preset;
    if (from === preset) return;
    saveDisplaySettings({ ...getDisplaySnapshot(), preset });
    track("preset_changed", { from, to: preset, where });
  }, []);

  const setTheme = useCallback((theme: Theme | null) => {
    saveDisplaySettings({ ...getDisplaySnapshot(), theme });
    track("theme_changed", { to: theme ?? "system" });
  }, []);

  const setFontScale = useCallback((fontScale: FontScale) => {
    const from = getDisplaySnapshot().fontScale;
    if (from === fontScale) return;
    saveDisplaySettings({ ...getDisplaySnapshot(), fontScale });
    track("font_changed", { from, to: fontScale });
  }, []);

  const setVoiceMode = useCallback((voiceMode: boolean) => {
    saveDisplaySettings({ ...getDisplaySnapshot(), voiceMode });
  }, []);

  return useMemo(
    () => ({ settings, update, setPreset, setTheme, setFontScale, setVoiceMode }),
    [settings, update, setPreset, setTheme, setFontScale, setVoiceMode],
  );
}

/** Components branch on the preset only for the home screen layout (§12.1). */
export function usePreset(): Preset {
  return useDisplaySettings().settings.preset;
}

/** The theme actually applied (system preference resolved). Client-only value. */
export function useResolvedTheme(): Theme {
  return useSyncExternalStore(
    subscribeDisplay,
    () => resolveTheme(getDisplaySnapshot()),
    () => "light" as const,
  );
}
