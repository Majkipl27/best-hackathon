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
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h2 id="events-teaser-title" className="text-2xl font-bold">
          {pl.events.title}
        </h2>
        {/* A link, left-aligned, the arrow right after the words. */}
        <Link
          href="/wydarzenia"
          className="inline-block rounded-(--radius-sm) py-2.5 font-bold text-primary underline underline-offset-4 hover:decoration-2"
        >
          {/* The arrow stays glued to the last word when the link wraps. */}
          {seeAllHead}
          <span className="whitespace-nowrap">
            {seeAllLast}
            <ArrowRight aria-hidden className="icon ml-1 inline align-[-0.25em]" />
          </span>
        </Link>
      </div>
      {isLoading ? <LoadingState /> : null}
      {error ? <ErrorState onRetry={() => mutate()} /> : null}
      {data && data.length === 0 ? (
        <p className="text-muted-foreground">{pl.events.empty}</p>
      ) : null}
      {data && data.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {data.slice(0, limit).map((e) => (
            <li key={e.id}>
              <EventRow event={e} />
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
