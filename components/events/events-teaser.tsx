"use client";

import Link from "next/link";
import useSWR from "swr";
import { ArrowRight } from "lucide-react";
import { ErrorState, LoadingState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { getEvents } from "@/lib/api/events";
import { pl } from "@/lib/copy/pl";

import { EventRow } from "./event-row";

/**
 * Home widget (UI's home imports it; props stay stable): the next few events with a link to
 * the full list. Renders its own <section> with an h2 „Wydarzenia”.
 */
export function EventsTeaser({ limit = 3 }: { limit?: number }) {
  const { data, error, isLoading, mutate } = useSWR("/api/events", () => getEvents());
  return (
    <section aria-labelledby="events-teaser-title" className="flex min-w-0 flex-col gap-3">
      <h2 id="events-teaser-title" className="text-2xl font-bold">
        {pl.events.title}
      </h2>
      {isLoading ? <LoadingState /> : null}
      {error ? <ErrorState onRetry={() => mutate()} /> : null}
      {data && data.length === 0 ? (
        <p className="text-muted-foreground">{pl.events.empty}</p>
      ) : null}
      {data && data.length > 0 ? (
        <ul className="flex flex-col border-t-(length:--line) border-border">
          {data.slice(0, limit).map((e) => (
            <li key={e.id}>
              <EventRow event={e} />
            </li>
          ))}
        </ul>
      ) : null}
      {/* „Wszystkie wydarzenia” after the list, left-aligned: read the list, then go further. */}
      <Button asChild variant="link" className="justify-start self-start text-left">
        <Link href="/wydarzenia">
          {pl.events.seeAll}
          <ArrowRight aria-hidden />
        </Link>
      </Button>
    </section>
  );
}
