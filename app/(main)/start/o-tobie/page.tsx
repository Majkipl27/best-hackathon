"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/app-chrome";
import { DistrictField, NameField } from "@/components/profile-fields";
import { ErrorState, LoadingState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { useRequireProfile } from "@/components/use-me";
import { updateMe } from "@/lib/api/account";
import { track } from "@/lib/analytics";
import { pl } from "@/lib/copy/pl";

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
  if (!me) return <LoadingState variant="form" />;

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
        <NameField
          value={nameValue}
          onChange={(v) => {
            setFirstName(v);
            setErrors((x) => ({ ...x, name: undefined }));
          }}
          error={errors.name}
        />
        <DistrictField
          value={districtValue}
          onChange={(v) => {
            setDistrict(v);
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
