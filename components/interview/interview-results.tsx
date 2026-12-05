"use client";

import Link from "next/link";
import { useState } from "react";
import useSWR from "swr";
import { CalendarDays, Lightbulb } from "lucide-react";

import { Card } from "@/components/app-chrome";
import { EmptyState, ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { getEvent, proposeEvent } from "@/lib/api/events";
import { formatWhen } from "@/lib/copy/format";
import { pl } from "@/lib/copy/pl";
import type { InterviewResult } from "@/lib/types";

import { CategoryTiles } from "./category-tiles";
import { SuggestedCard } from "./suggested-card";

type Done = Extract<InterviewResult, { status: "done" }>;

function EventMatch({ id }: { id: string }) {
  const { data } = useSWR(`/api/events/${id}`, () => getEvent(id));
  if (!data) return null; // a missing event is simply not suggested
  return (
    <Card as="li">
      <p className="flex items-center gap-2 font-bold">
        <CalendarDays aria-hidden className="icon text-primary" />
        {data.title}
      </p>
      <p>
        {formatWhen(data.startsAt)} · {data.placeName}
      </p>
      <Button asChild variant="secondary">
        <Link href={`/wydarzenia/${data.id}`}>{pl.interview.eventLink}</Link>
      </Button>
    </Card>
  );
}

function Proposal({ proposal }: { proposal: NonNullable<Done["eventProposal"]> }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  async function send() {
    setState("sending");
    try {
      await proposeEvent({
        text: proposal.text,
        category: proposal.category ?? undefined,
        canLead: proposal.canLead,
      });
      setState("sent");
    } catch {
      setState("error");
    }
  }
  return (
    <Card as="section" aria-labelledby="proposal-title">
      <h2 id="proposal-title" className="flex items-center gap-2 text-xl font-bold">
        <Lightbulb aria-hidden className="icon text-primary" />
        {pl.interview.proposalTitle}
      </h2>
      <p>{proposal.text}</p>
      {state === "sent" ? (
        <p role="status" className="font-bold text-(--success)">
          {pl.interview.proposalSent}
        </p>
      ) : (
        <>
          {state === "error" ? <ErrorState onRetry={() => void send()} /> : null}
          <Button variant="secondary" onClick={() => void send()} disabled={state === "sending"}>
            {pl.interview.proposalCta}
          </Button>
        </>
      )}
    </Card>
  );
}

/** After the interview: 2–3 one-tap cards, matching events, an optional event proposal. */
export function InterviewResults({ result, onRestart }: { result: Done; onRestart: () => void }) {
  return (
    <div className="flex flex-col gap-(--gap)">
      {result.announcements.length > 0 ? (
        <section aria-labelledby="results-title" className="flex flex-col gap-3">
          <h2
            id="results-title"
            tabIndex={-1}
            className="text-2xl font-bold outline-none sm:text-3xl"
          >
            {pl.interview.resultsTitle}
          </h2>
          <p className="text-muted-foreground">{pl.interview.resultsHint}</p>
          <ul className="flex flex-col border-t-(length:--line) border-border">
            {result.announcements.map((a, i) => (
              <li key={`${a.categorySlug}-${i}`}>
                <SuggestedCard suggestion={a} source="interview" />
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <>
          <h2 id="results-title" tabIndex={-1} className="sr-only">
            {pl.interview.resultsTitle}
          </h2>
          <EmptyState title={pl.interview.nothingFound} />
          <CategoryTiles />
        </>
      )}

      {result.eventMatches.length > 0 ? (
        <section aria-labelledby="event-matches-title" className="flex flex-col gap-3">
          <h2 id="event-matches-title" className="text-2xl font-bold">
            {pl.interview.eventMatchesTitle}
          </h2>
          <ul className="flex flex-col gap-3">
            {result.eventMatches.map((id) => (
              <EventMatch key={id} id={id} />
            ))}
          </ul>
        </section>
      ) : null}

      {result.eventProposal ? <Proposal proposal={result.eventProposal} /> : null}

      <Button variant="ghost" className="self-start" onClick={onRestart}>
        {pl.interview.restart}
      </Button>
    </div>
  );
}
