import { Suspense } from "react";
import type { Metadata } from "next";
import { OrgContactsPage } from "@/components/events/org/org-pages";
import { LoadingState } from "@/components/states";
import { pl } from "@/lib/copy/pl";

export const metadata: Metadata = { title: `${pl.events.org.nav.contacts} · ${pl.app.name}` };

export default function Page() {
  return (
    <Suspense fallback={<LoadingState shape="page" />}>
      <OrgContactsPage />
    </Suspense>
  );
}
