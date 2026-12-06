"use client";

import Link from "next/link";
import useSWR from "swr";
import { ArrowRight } from "lucide-react";
import { ErrorState, LoadingState } from "@/components/states";
import { getEvents } from "@/lib/api/events";
import { pl } from "@/lib/copy/pl";

import { EventRow } from "./event-row";

/**
 * Home widget (UI's home imports it; props stay stable): the next few events with a link to
 * the full list. Renders its own <section> with an h2 „Wydarzenia”.
 */
const seeAllHead = pl.events.seeAll.slice(0, pl.events.seeAll.lastIndexOf(" ") + 1);
const seeAllLast = pl.events.seeAll.slice(pl.events.seeAll.lastIndexOf(" ") + 1);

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
        <ul className="flex flex-col border-t-(length:--line) border-(--color-outline-variant)">
          {data.slice(0, limit).map((e) => (
            <li key={e.id}>
              <EventRow event={e} />
            </li>
          ))}
        </ul>
      ) : null}
      {/* Klarowny: „Wszystkie wydarzenia” after the list, left-aligned (read, then go further).
          Inline flow with the arrow glued to the last word, so a wrapped label keeps it close. */}
      <Link
        href="/wydarzenia"
        className="self-start rounded-(--radius-sm) py-2.5 font-bold text-(--color-link) underline underline-offset-4 hover:decoration-2"
      >
        {seeAllHead}
        <span className="whitespace-nowrap">
          {seeAllLast}
          <ArrowRight aria-hidden className="icon ml-1 inline align-[-0.25em]" />
        </span>
      </Link>
    </section>
  );
}
