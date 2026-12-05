"use client";

import { useCallback, useMemo } from "react";
import useSWR from "swr";
import { getMe, updateMe } from "@/lib/api/account";
import { track } from "@/lib/analytics";
import { usePreferences } from "@/lib/preferences/client";
import type { FontScale, Preset, Theme } from "@/lib/types";

type Where = "onboarding" | "settings" | "design_system";

/**
 * UI wrapper around Foundation's usePreferences(): same switches, plus the
 * analytics events (§11) and voice mode, which lives on the profile only.
 * Voice mode is null while signed out or loading.
 */
export function useDisplaySettings() {
  const prefs = usePreferences();
  const { data: me, mutate } = useSWR("/api/me", getMe, { shouldRetryOnError: false });

  const setPreset = useCallback(
    (preset: Preset, where: Where = "settings") => {
      if (prefs.preset === preset) return;
      track("preset_changed", { from: prefs.preset, to: preset, where });
      prefs.setPreset(preset);
    },
    [prefs],
  );

  const setTheme = useCallback(
    (theme: Theme) => {
      if (prefs.theme === theme) return;
      track("theme_changed", { to: theme });
      prefs.setTheme(theme);
    },
    [prefs],
  );

  const setFontScale = useCallback(
    (fontScale: FontScale) => {
      if (prefs.fontScale === fontScale) return;
      track("font_changed", { from: prefs.fontScale, to: fontScale });
      prefs.setFontScale(fontScale);
    },
    [prefs],
  );

  const setVoiceMode = useCallback(
    (voiceMode: boolean) => {
      if (!me) return;
      void mutate(updateMe({ voiceMode }), {
        optimisticData: { ...me, voiceMode },
        rollbackOnError: true,
      }).catch(() => {});
    },
    [me, mutate],
  );

  return useMemo(
    () => ({
      preset: prefs.preset,
      theme: prefs.theme,
      fontScale: prefs.fontScale,
      voiceMode: me ? me.voiceMode : null,
      setPreset,
      setTheme,
      setFontScale,
      setVoiceMode,
    }),
    [
      prefs.preset,
      prefs.theme,
      prefs.fontScale,
      me,
      setPreset,
      setTheme,
      setFontScale,
      setVoiceMode,
    ],
  );
}

export { usePreset } from "@/lib/preferences/client";
