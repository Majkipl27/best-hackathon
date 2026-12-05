import type { Metadata } from "next";
import { PageHeader } from "@/components/app-chrome";
import { HistoryView } from "@/components/history/history-view";
import { pl } from "@/lib/copy/pl";

export const metadata: Metadata = { title: `${pl.history.title} · ${pl.app.name}` };

/** Volunteer history (§5.5). Owned by Pitch & data. */
export default function HistoryPage() {
  return (
    <>
      <PageHeader title={pl.history.title} back="/profil" />
      <HistoryView />
    </>
  );
}
