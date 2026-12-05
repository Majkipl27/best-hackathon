"use client";

import { cn } from "cn";
import { Contrast, Moon, MonitorSmartphone, Sun } from "lucide-react";
import { RadioChoice, Switch } from "@/components/ui/choice";
import { Button } from "@/components/ui/button";
import { FONT_MULTIPLIER, FONT_SCALES, PRESETS, type FontScale, type Theme } from "@/lib/brand";
import { pl } from "@/lib/copy/pl";
import { useDisplaySettings } from "./use-display-settings";

type ThemeChoice = Theme | "system";

const THEME_ICONS = { system: MonitorSmartphone, light: Sun, dark: Moon, contrast: Contrast };

/**
 * The three switches (+ voice mode). Used in Profil → Wygląd, in onboarding,
 * and at the top of /design-system. `compact` puts everything in one row.
 */
export function DisplaySettingsPanel({
  where = "settings",
  compact = false,
  showVoice = true,
  idPrefix = "display",
  className,
}: {
  where?: "settings" | "onboarding" | "design_system";
  compact?: boolean;
  showVoice?: boolean;
  idPrefix?: string;
  className?: string;
}) {
  const { settings, setPreset, setTheme, setFontScale, setVoiceMode } = useDisplaySettings();
  const d = pl.display;

  const themeOptions = (["system", "light", "dark", "contrast"] as const).map((t) => {
    const Icon = THEME_ICONS[t];
    return {
      value: t as ThemeChoice,
      label: t === "system" ? d.themeSystem : d.themes[t],
      icon: <Icon aria-hidden className="icon" />,
    };
  });

  return (
    <div
      className={cn(
        "flex flex-col gap-6",
        compact && "gap-4 lg:flex-row lg:flex-wrap lg:items-start",
        className,
      )}
    >
      <RadioChoice
        name={`${idPrefix}-preset`}
        legend={d.presetLabel}
        layout={compact ? "segmented" : "stack"}
        value={settings.preset}
        onChange={(p) => setPreset(p, where)}
        options={PRESETS.map((p) => ({
          value: p,
          label: d.presets[p].name,
          hint: compact ? undefined : d.presets[p].hint,
        }))}
      />
      <RadioChoice
        name={`${idPrefix}-theme`}
        legend={d.themeLabel}
        layout={compact ? "segmented" : "chips"}
        value={settings.theme ?? "system"}
        onChange={(t) => setTheme(t === "system" ? null : t)}
        options={themeOptions}
      />
      <RadioChoice
        name={`${idPrefix}-font`}
        legend={d.fontLabel}
        layout="segmented"
        value={settings.fontScale}
        onChange={(f) => setFontScale(f)}
        options={FONT_SCALES.map((f) => ({
          value: f,
          // Each option previews its own size.
          label: <span style={{ fontSize: `${FONT_MULTIPLIER[f]}em` }}>{d.fonts[f]}</span>,
          hint: <span className="sr-only">{d.fontNames[f]}</span>,
        }))}
      />
      {showVoice ? (
        <Switch
          id={`${idPrefix}-voice`}
          label={d.voiceLabel}
          hint={compact ? undefined : d.voiceHint}
          checked={settings.voiceMode}
          onChange={setVoiceMode}
          className={cn(compact && "lg:min-w-64")}
        />
      ) : null}
    </div>
  );
}

/**
 * „Aa / Większe litery” on the very first screen, before sign-up (§12.4).
 * Each tap steps A → A+ → A++ → A.
 */
export function BiggerTextButton({ className }: { className?: string }) {
  const { settings, setFontScale } = useDisplaySettings();
  const next = ((settings.fontScale % 3) + 1) as FontScale;
  return (
    <Button
      variant="secondary"
      onClick={() => setFontScale(next)}
      className={className}
      aria-label={`${pl.display.biggerText}: ${pl.display.fontNames[settings.fontScale]}`}
    >
      <span aria-hidden className="text-xl leading-none">
        {pl.display.biggerTextShort}
      </span>
      <span aria-hidden>{pl.display.biggerText}</span>
      <span aria-hidden className="rounded-full bg-muted px-2 text-sm">
        {pl.display.fonts[settings.fontScale]}
      </span>
    </Button>
  );
}
