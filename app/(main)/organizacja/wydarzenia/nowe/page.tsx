import { Suspense } from "react";
import type { Metadata } from "next";
import { OrgNewEventPage } from "@/components/events/org/org-pages";
import { LoadingState } from "@/components/states";
import { pl } from "@/lib/copy/pl";

export const metadata: Metadata = { title: `${pl.events.org.newTitle} · ${pl.app.name}` };

export default function Page() {
  return (
    <Suspense fallback={<LoadingState variant="form" />}>
      <OrgNewEventPage />
    </Suspense>
  );
}
