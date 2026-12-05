import { Suspense } from "react";
import type { Metadata } from "next";
import { OrgProposalsPage } from "@/components/events/org/org-pages";
import { LoadingState } from "@/components/states";
import { pl } from "@/lib/copy/pl";

export const metadata: Metadata = { title: `${pl.events.org.nav.proposals} · ${pl.app.name}` };

export default function Page() {
  return (
    <Suspense fallback={<LoadingState shape="page" />}>
      <OrgProposalsPage />
    </Suspense>
  );
}
