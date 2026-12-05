import type { Metadata } from "next";
import { PageHeader } from "@/components/app-chrome";
import { VolunteerSettingsForm } from "@/components/history/volunteer-settings-form";
import { pl } from "@/lib/copy/pl";

export const metadata: Metadata = { title: `${pl.history.settingsTitle} · ${pl.app.name}` };

/** Profil → Pomagam: volunteer setup (§5.1). Owned by Pitch & data. */
export default function VolunteerSettingsPage() {
  return (
    <>
      <PageHeader title={pl.history.settingsTitle} back="/profil">
        <p className="text-muted-foreground">{pl.history.settingsIntro}</p>
      </PageHeader>
      <VolunteerSettingsForm />
    </>
  );
}
