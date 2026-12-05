"use client";

import Link from "next/link";
import useSWR from "swr";
import { Lightbulb } from "lucide-react";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { getEvents } from "@/lib/api/events";
import { pl } from "@/lib/copy/pl";
import type { EventItem } from "@/lib/types";

import { isSignedOut } from "./errors";
import { EventRow } from "./event-row";
import { isThisWeek } from "./format";
import { useNow } from "./use-now";

const t = pl.events;

function Group({ id, title, events }: { id: string; title: string; events: EventItem[] }) {
  if (events.length === 0) return null;
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className="text-xl font-bold">
        {title}
      </h2>
      <ul className="lista-group flex min-w-0 flex-col divide-y divide-border overflow-hidden rounded-(--radius) bg-card [border:var(--group-border)]">
        {events.map((e) => (
          <li key={e.id}>
            <EventRow event={e} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function ProposeLink() {
  return (
    <Button asChild variant="secondary" className="self-start">
      <Link href="/wydarzenia/zaproponuj">
        <Lightbulb aria-hidden />
        {t.proposeCta}
      </Link>
    </Button>
  );
}

/** „Wydarzenia”: „Ten tydzień” (next 7 days) and „Później”, soonest first. */
export function EventsList() {
  const now = useNow();
  const { data, error, isLoading, mutate } = useSWR("/api/events", () => getEvents());

  if (error) {
    return isSignedOut(error) ? (
      <EmptyState title={t.signInFirst} action={<SignInLink />} />
    ) : (
      <ErrorState onRetry={() => mutate()} />
    );
  }
  if (isLoading || !data || !now) return <LoadingState />;
  if (data.length === 0) return <EmptyState title={t.empty} action={<ProposeLink />} />;

  const week = data.filter((e) => isThisWeek(e.startsAt, now));
  const later = data.filter((e) => !isThisWeek(e.startsAt, now));
  return (
    <div className="flex flex-col gap-8">
      <Group id="events-week" title={t.thisWeek} events={week} />
      <Group id="events-later" title={t.later} events={later} />
      <ProposeLink />
    </div>
  );
}

export function SignInLink() {
  return (
    <Button asChild>
      <Link href="/start">{t.signIn}</Link>
    </Button>
  );
}
