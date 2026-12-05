import { Suspense } from "react";
import type { Metadata } from "next";
import { EventDetails } from "@/components/events/event-details";
import { LoadingState } from "@/components/states";
import { pl } from "@/lib/copy/pl";

/**
 * Blocking route until UI wraps <BottomNav> (usePathname) in <Suspense> in app/(main)/layout.tsx;
 * without it, prerendering a dynamic route fails the build. Request in STATUS.md → EVT.
 */
export const instant = false;

export const metadata: Metadata = { title: `${pl.events.title} · ${pl.app.name}` };

export default function EventPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<LoadingState />}>
      <EventDetails params={params} />
    </Suspense>
  );
}
