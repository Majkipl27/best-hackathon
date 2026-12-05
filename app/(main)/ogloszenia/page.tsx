import { Suspense } from "react";
import type { Metadata } from "next";

import { LoadingState } from "@/components/states";
import { AnnouncementsScreen } from "@/components/matching/announcements-screen";
import { pl } from "@/lib/copy/pl";

export const metadata: Metadata = { title: `${pl.nav.announcements} · ${pl.app.name}` };

/** Ogłoszenia: the senior's own announcements and „Ogłoszenia w okolicy” for volunteers. */
export default function AnnouncementsPage() {
  return (
    <Suspense fallback={<LoadingState shape="page" />}>
      <AnnouncementsScreen />
    </Suspense>
  );
}
