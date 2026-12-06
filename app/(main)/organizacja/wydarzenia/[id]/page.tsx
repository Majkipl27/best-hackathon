import { Suspense } from "react";
import type { Metadata } from "next";
import { OrgEditEventPage } from "@/components/events/org/org-pages";
import { LoadingState } from "@/components/states";
import { pl } from "@/lib/copy/pl";

export const metadata: Metadata = { title: `${pl.events.org.editTitle} · ${pl.app.name}` };

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<LoadingState variant="detail" />}>
      <OrgEditEventPage params={params} />
    </Suspense>
  );
}
