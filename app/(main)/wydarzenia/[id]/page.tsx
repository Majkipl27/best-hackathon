import { Suspense } from "react";
import type { Metadata } from "next";
import { EventDetails } from "@/components/events/event-details";
import { LoadingState } from "@/components/states";
import { pl } from "@/lib/copy/pl";

export const metadata: Metadata = { title: `${pl.events.title} · ${pl.app.name}` };

export default function EventPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<LoadingState variant="detail" />}>
      <EventDetails params={params} />
    </Suspense>
  );
}
