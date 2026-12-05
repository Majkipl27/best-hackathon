import { Suspense } from "react";
import type { Metadata } from "next";
import { OrgReportsPage } from "@/components/events/org/org-pages";
import { LoadingState } from "@/components/states";
import { pl } from "@/lib/copy/pl";

export const metadata: Metadata = { title: `${pl.events.org.nav.reports} · ${pl.app.name}` };

export default function Page() {
  return (
    <Suspense fallback={<LoadingState shape="page" />}>
      <OrgReportsPage />
    </Suspense>
  );
}
