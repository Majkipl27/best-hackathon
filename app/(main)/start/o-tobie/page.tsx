"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/app-chrome";
import { ErrorState, LoadingState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { SelectField, TextField } from "@/components/ui/field";
import { useRequireProfile } from "@/components/use-me";
import { MicButton } from "@/components/voice";
import { updateMe } from "@/lib/api/account";
import { GLIWICE_DISTRICTS } from "@/lib/account/districts";
import { track } from "@/lib/analytics";
import { pl } from "@/lib/copy/pl";

const DISTRICTS = Object.keys(GLIWICE_DISTRICTS)
  .sort((a, b) => a.localeCompare(b, "pl"))
  .map((d) => ({ value: d, label: d }));

/** „Halina.” / „mam na imię halina” → „Halina” (voice answers come as sentences). */
function cleanName(text: string): string {
  const t = text
    .trim()
    .replace(/^(mam na imię|nazywam się|jestem)\s+/i, "")
    .replace(/[.!?,]+$/, "")
    .split(/\s+/)[0];
  return t ? t.charAt(0).toLocaleUpperCase("pl") + t.slice(1) : "";
}

/** First name + district (§5.1 step 4), never an exact address. Ends onboarding. */
export default function AboutYouPage() {
  const router = useRouter();
  const { me, error, mutate } = useRequireProfile({ onboarded: false });
  const [firstName, setFirstName] = useState<string | null>(null);
  const [district, setDistrict] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ name?: string; district?: string }>({});
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState(false);

  const o = pl.onboarding;

  if (error) return <ErrorState onRetry={() => void mutate()} />;
  if (!me) return <LoadingState />;

  // Prefill from the profile (e.g. after going back), without an effect.
  const nameValue = firstName ?? me.firstName;
  const districtValue = district ?? me.district;

  async function finish() {
    const name = nameValue.trim();
    const next = {
      name: name ? undefined : o.nameRequired,
      district: districtValue ? undefined : o.districtRequired,
    };
    setErrors(next);
    if (next.name || next.district) return;
    setBusy(true);
    setSaveError(false);
    try {
      const profile = await mutate(
        updateMe({ firstName: name, district: districtValue, onboardingDone: true }),
        { revalidate: false },
      );
      const volunteer = profile ? profile.canHelp && !profile.isSenior : false;
      track("onboarding_completed", {
        role: volunteer ? "volunteer" : "senior",
        preset: profile?.preset ?? "standard",
      });
      // Volunteers continue to their setup (Pitch & data's screen); seniors land on home.
      router.replace(volunteer ? "/profil/pomagam" : "/");
    } catch {
      setSaveError(true);
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title={o.nameTitle} back="/start/wiek">
        <p className="text-muted-foreground">{o.step(2, 2)}</p>
      </PageHeader>
      <form
        noValidate
        className="flex flex-col gap-6"
        onSubmit={(e) => {
          e.preventDefault();
          void finish();
        }}
      >
        <TextField
          id="first-name"
          label={o.nameLabel}
          hint={o.nameHint}
          autoComplete="given-name"
          autoCapitalize="words"
          maxLength={40}
          value={nameValue}
          onChange={(e) => {
            setFirstName(e.target.value);
            setErrors((x) => ({ ...x, name: undefined }));
          }}
          error={errors.name}
          voice={
            <MicButton
              onText={(t) => {
                setFirstName(cleanName(t));
                setErrors((x) => ({ ...x, name: undefined }));
              }}
            />
          }
        />
        <SelectField
          id="district"
          label={o.districtLabel}
          hint={o.districtHint}
          placeholder={o.districtPlaceholder}
          options={DISTRICTS}
          value={districtValue}
          onChange={(e) => {
            setDistrict(e.target.value);
            setErrors((x) => ({ ...x, district: undefined }));
          }}
          error={errors.district}
        />
        {saveError ? <ErrorState /> : null}
        <Button type="submit" size="lg" disabled={busy}>
          {busy ? o.saving : o.finish}
        </Button>
      </form>
    </>
  );
}
