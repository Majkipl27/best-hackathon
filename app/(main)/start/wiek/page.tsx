"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { focusPageHeading, PageHeader } from "@/components/app-chrome";
import { PresetPreview } from "@/components/preset-preview";
import { ErrorState, LoadingState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { RadioChoice } from "@/components/ui/choice";
import { useRequireProfile } from "@/components/use-me";
import { updateMe } from "@/lib/api/account";
import { defaultPresetFlag, track } from "@/lib/analytics";
import { OFFER_PROSTY_FOR, PRESET_FOR_AGE, VOICE_DEFAULT_FOR } from "@/lib/brand";
import { AGE_RANGES } from "@/lib/contracts/enums";
import { pl } from "@/lib/copy/pl";
import { usePreferences } from "@/lib/preferences/client";
import type { AgeRange, Preset } from "@/lib/types";

/**
 * Age range → default preset (§12.2). 65+ gets the Prosty offer with both
 * looks side by side; nothing is forced. Only the range is stored.
 */
export default function AgePage() {
  const router = useRouter();
  const { me, error, mutate } = useRequireProfile({ onboarded: false });
  const prefs = usePreferences();
  const [age, setAge] = useState<AgeRange | null>(null);
  const [offer, setOffer] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState(false);

  const o = pl.onboarding;

  async function save(range: AgeRange, preset: Preset) {
    setBusy(true);
    setSaveError(false);
    try {
      if (prefs.preset !== preset) {
        track("preset_changed", { from: prefs.preset, to: preset, where: "onboarding" });
      }
      prefs.setPreset(preset);
      await mutate(updateMe({ ageRange: range, preset, voiceMode: VOICE_DEFAULT_FOR[preset] }), {
        revalidate: false,
      });
      router.push("/start/o-tobie");
    } catch {
      setSaveError(true);
      setBusy(false);
    }
  }

  // „Dalej” swaps the age question for the Prosty offer on the same route: keep focus on it.
  const [stepChanged, setStepChanged] = useState(false);
  useEffect(() => {
    if (stepChanged) focusPageHeading();
  }, [offer, stepChanged]);

  function next() {
    if (!age) return setFieldError(o.ageRequired);
    if (OFFER_PROSTY_FOR.includes(age)) {
      setStepChanged(true);
      return setOffer(true);
    }
    void save(age, defaultPresetFlag() ?? PRESET_FOR_AGE[age]);
  }

  if (error) return <ErrorState onRetry={() => void mutate()} />;
  if (!me) return <LoadingState variant="form" />;

  if (offer && age) {
    // A/B flag may pre-select Prosty; otherwise Standard is first.
    const suggested: Preset = defaultPresetFlag() === "prosty" ? "prosty" : "standard";
    const choices: Preset[] =
      suggested === "prosty" ? ["prosty", "standard"] : ["standard", "prosty"];
    return (
      <>
        <PageHeader title={o.simplerTitle}>
          <p className="text-lg">{o.simplerBody}</p>
        </PageHeader>
        <ul className="grid grid-cols-2 gap-3">
          {choices.map((p) => (
            <li key={p} className="flex min-w-0 flex-col gap-3">
              <PresetPreview preset={p} />
              <p className="font-bold">{pl.display.presets[p].name}</p>
              <p className="text-sm text-muted-foreground">{pl.display.presets[p].hint}</p>
              <Button
                variant={p === "prosty" ? "primary" : "secondary"}
                onClick={() => void save(age, p)}
                disabled={busy}
                className="mt-auto"
              >
                <Check aria-hidden />
                {o.chooseThis}
                <span className="sr-only">: {pl.display.presets[p].name}</span>
              </Button>
            </li>
          ))}
        </ul>
        {saveError ? <ErrorState /> : null}
        <p className="text-muted-foreground">{pl.display.changeLater}</p>
        <Button
          variant="ghost"
          className="self-start"
          onClick={() => {
            setStepChanged(true);
            setOffer(false);
          }}
        >
          {pl.common.back}
        </Button>
      </>
    );
  }

  return (
    <>
      <PageHeader title={o.ageTitle}>
        <p className="text-muted-foreground">{o.step(1, 2)}</p>
        <p className="text-lg">{o.ageHint}</p>
      </PageHeader>
      <form
        noValidate
        className="flex flex-col gap-6"
        onSubmit={(e) => {
          e.preventDefault();
          next();
        }}
      >
        <RadioChoice
          name="age"
          legend={o.ageTitle}
          legendHidden
          layout="stack"
          value={age}
          onChange={(v) => {
            setAge(v);
            setFieldError(null);
          }}
          options={AGE_RANGES.map((r) => ({ value: r, label: o.ageRanges[r] }))}
        />
        {fieldError ? (
          <p role="alert" className="font-bold text-(--danger)">
            {fieldError}
          </p>
        ) : null}
        {saveError ? <ErrorState /> : null}
        <Button type="submit" size="lg" disabled={busy}>
          {busy ? o.saving : pl.common.next}
        </Button>
      </form>
    </>
  );
}
