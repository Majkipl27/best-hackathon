import type { Metadata } from "next";
import { PageHeader } from "@/components/app-chrome";
import { DisplaySettingsPanel } from "@/components/display/display-settings-panel";
import { pl } from "@/lib/copy/pl";

export const metadata: Metadata = { title: `${pl.display.title} · ${pl.app.name}` };

/** Profil → Wygląd: preset, colours, font size, voice mode (§12.1). */
export default function SettingsPage() {
  return (
    <>
      <PageHeader title={pl.display.title} back="/profile">
        <p className="text-muted-foreground">{pl.display.changeLater}</p>
      </PageHeader>
      <DisplaySettingsPanel where="settings" />
    </>
  );
}
