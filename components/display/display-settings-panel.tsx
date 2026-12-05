"use client";

import { cn } from "cn";
import { Contrast, Moon, Sun } from "lucide-react";
import { RadioChoice, Switch } from "@/components/ui/choice";
import { Button } from "@/components/ui/button";
import { FONT_MULTIPLIER } from "@/lib/brand";
import { FONT_SCALES, PRESETS, THEMES } from "@/lib/contracts/enums";
import { pl } from "@/lib/copy/pl";
import type { FontScale } from "@/lib/types";
import { useDisplaySettings } from "./use-display-settings";

const THEME_ICONS = { light: Sun, dark: Moon, contrast: Contrast };

/**
 * The three switches (+ voice mode when signed in). Used in Profil → Wygląd,
 * in onboarding, and at the top of /design-system. `compact` = denser layout.
 * Without a saved choice the theme follows the system (Foundation's head script).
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
  const s = useDisplaySettings();
  const d = pl.display;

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
        value={s.preset}
        onChange={(p) => s.setPreset(p, where)}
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
        value={s.theme}
        onChange={s.setTheme}
        options={THEMES.map((t) => {
          const Icon = THEME_ICONS[t];
          return { value: t, label: d.themes[t], icon: <Icon aria-hidden className="icon" /> };
        })}
      />
      <RadioChoice
        name={`${idPrefix}-font`}
        legend={d.fontLabel}
        layout="segmented"
        value={s.fontScale}
        onChange={s.setFontScale}
        options={FONT_SCALES.map((f) => ({
          value: f,
          // Each option previews its own size.
          label: <span style={{ fontSize: `${FONT_MULTIPLIER[f]}em` }}>{d.fonts[f]}</span>,
          hint: <span className="sr-only">{d.fontNames[f]}</span>,
        }))}
      />
      {showVoice && s.voiceMode !== null ? (
        <Switch
          id={`${idPrefix}-voice`}
          label={d.voiceLabel}
          hint={compact ? undefined : d.voiceHint}
          checked={s.voiceMode}
          onChange={s.setVoiceMode}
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
  const { fontScale, setFontScale } = useDisplaySettings();
  const next = ((fontScale % 3) + 1) as FontScale;
  return (
    <Button variant="secondary" onClick={() => setFontScale(next)} className={className}>
      {/* Name from content, so it matches what is on screen (WCAG 2.5.3); the size in words
          is added for screen readers only. */}
      <span className="text-xl leading-none">{pl.display.biggerTextShort}</span>{" "}
      <span>{pl.display.biggerText}</span>{" "}
      <span className="rounded-full bg-muted px-2 text-sm">{pl.display.fonts[fontScale]}</span>
      <span className="sr-only">: {pl.display.fontNames[fontScale]}</span>
    </Button>
  );
}
