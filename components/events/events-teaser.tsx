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
      {/* Inline flow, not a flex box, and the last word glued to the arrow: when the label wraps,
          the arrow stays right after the text instead of drifting to the far edge or a line of
          its own. */}
      <Button asChild variant="link" className="-ml-1 block self-start py-2 text-left">
        <Link href="/wydarzenia">
          <GluedArrow text={pl.events.seeAll} />
        </Link>
      </Button>
    </section>
  );
}

/** „Wszystkie wydarzenia →” with the arrow kept on the line of the last word. */
function GluedArrow({ text }: { text: string }) {
  const at = text.lastIndexOf(" ");
  return (
    <>
      {at > 0 ? `${text.slice(0, at)} ` : null}
      <span className="whitespace-nowrap">
        {text.slice(at + 1)}
        <ArrowRight aria-hidden className="ml-1 inline size-[1.1em] align-[-0.2em]" />
      </span>
    </>
  );
}
