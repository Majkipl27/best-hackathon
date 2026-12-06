"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { CalendarDays, ChevronRight, HandHeart } from "lucide-react";

import { EmptyState, ErrorState, LoadingState, StatusMessage } from "@/components/states";
import { Button } from "@/components/ui/button";
import { RowIcon } from "@/components/ui/list";
import { ApiClientError } from "@/lib/api/client";
import { dismissSuggestion, getSuggestions } from "@/lib/api/matching";
import { pl } from "@/lib/copy/pl";
import { formatWhen } from "@/lib/copy/format";
import type { Suggestion } from "@/lib/types";

import { AnnouncementCard } from "./announcement-card";
import { useCategories, useNow } from "./hooks";
import { SignedOut } from "./me-gate";

export const SUGGESTIONS_KEY = "/api/suggestions";

/**
 * Volunteer's suggestions (§5.3): few, each with a personal reason. Home page widget
 * (UI imports it) and reused on „Ogłoszenia”. Props are stable: `limit`, `headingLevel`,
 * `showHeading`.
 *
 * „Chętnie pomogę” → /ogloszenia/:id?pomoc=1 (drafted intro, then „Wyślij” = 2 taps).
 * Event invitations → /wydarzenia/:id.
 */
export function SuggestionsList({
  limit,
  showHeading = true,
  headingLevel = 2,
}: {
  /** Show at most this many (default: all; the server already limits them). */
  limit?: number;
  showHeading?: boolean;
  headingLevel?: 2 | 3;
}) {
  const { data, error, isLoading, mutate } = useSWR(SUGGESTIONS_KEY, getSuggestions, {
    revalidateOnFocus: true,
  });
  const { byId } = useCategories();
  const now = useNow();
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const H = headingLevel === 2 ? "h2" : "h3";
  const CardH = headingLevel === 2 ? "h3" : "h4";
  const headingRef = useRef<HTMLHeadingElement>(null);

  async function dismiss(s: Suggestion) {
    setBusy(s.id);
    setStatus(null);
    try {
      await mutate(
        async (cur) => {
          await dismissSuggestion(s.id);
          return (cur ?? []).filter((x) => x.id !== s.id);
        },
        {
          optimisticData: (cur) => (cur ?? []).filter((x) => x.id !== s.id),
          rollbackOnError: true,
          revalidate: false,
        },
      );
      setStatus(pl.suggestion.dismissed);
      // The card (and its focused button) is gone: keep keyboard users in this section.
      headingRef.current?.focus();
    } catch {
      setStatus(pl.connection.actionFailed);
    } finally {
      setBusy(null);
    }
  }

  const list = limit ? data?.slice(0, limit) : data;

  return (
    <section aria-labelledby="suggestions-heading" className="flex flex-col gap-3">
      <H
        id="suggestions-heading"
        ref={headingRef}
        tabIndex={-1}
        className={showHeading ? "text-2xl font-bold outline-none" : "sr-only"}
      >
        {pl.home.suggestionsTitle}
      </H>
      {isLoading ? (
        <LoadingState />
      ) : error instanceof ApiClientError && error.status === 401 ? (
        <SignedOut />
      ) : error ? (
        <ErrorState onRetry={() => void mutate()} />
      ) : !list || list.length === 0 ? (
        <EmptyState title={pl.home.noSuggestions}>
          <Button asChild variant="link" className="w-fit">
            <Link href="/ogloszenia?widok=okolica">{pl.suggestion.seeNearby}</Link>
          </Button>
        </EmptyState>
      ) : (
        <ul className="lista-group flex min-w-0 flex-col divide-y divide-border overflow-hidden rounded-(--radius) bg-card [border:var(--group-border)]">
          {list.map((s) =>
            s.kind === "announcement" && s.announcement ? (
              <AnnouncementCard
                key={s.id}
                a={s.announcement}
                category={byId.get(s.announcement.categoryId)}
                viewer="helper"
                now={now}
                headingLevel={headingLevel === 2 ? 3 : 4}
              >
                <Reason s={s} />
                <div className="flex flex-wrap items-center gap-1">
                  <Button asChild size="sm">
                    <Link href={`/ogloszenia/${s.announcement.id}?pomoc=1`}>
                      <HandHeart aria-hidden />
                      <span>{pl.suggestion.helpCta}</span>
                    </Link>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="px-1.5"
                    pending={busy === s.id}
                    onClick={() => void dismiss(s)}
                  >
                    {pl.suggestion.notNow}
                  </Button>
                </div>
              </AnnouncementCard>
            ) : s.kind === "event" && s.event ? (
              <li
                key={s.id}
                className="flex min-w-0 flex-col gap-2 px-(--row-pad-x) py-(--row-pad-y)"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <RowIcon tone="tint" className="row-icon-tight mt-1 size-[2.25rem]">
                    <CalendarDays />
                  </RowIcon>
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <p className="text-xs font-bold text-muted-foreground">
                      {pl.suggestion.eventFrom(s.event.orgName)}
                    </p>
                    <CardH className="text-lg leading-snug font-bold [overflow-wrap:anywhere]">
                      <Link
                        href={`/wydarzenia/${s.event.id}`}
                        className="inline-flex min-h-(--tap) max-w-full items-center gap-1 hover:underline active:opacity-75"
                      >
                        <span>{s.event.title}</span>
                        <ChevronRight
                          aria-hidden
                          className="size-[1.1em] shrink-0 text-muted-foreground"
                        />
                      </Link>
                    </CardH>
                    <p className="text-sm text-muted-foreground">
                      {formatWhen(s.event.startsAt, now)} · {s.event.placeName}
                    </p>
                  </div>
                </div>
                <div className="flex min-w-0 flex-col gap-2 sm:pl-[3.25rem]">
                  <Reason s={s} />
                  <div className="flex flex-wrap items-center gap-1">
                    <Button asChild size="sm">
                      <Link href={`/wydarzenia/${s.event.id}`}>{pl.suggestion.eventCta}</Link>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="px-1.5"
                      pending={busy === s.id}
                      onClick={() => void dismiss(s)}
                    >
                      {pl.suggestion.notNow}
                    </Button>
                  </div>
                </div>
              </li>
            ) : null,
          )}
        </ul>
      )}
      <StatusMessage>{status}</StatusMessage>
    </section>
  );
}

/** „Dlaczego Ty?”: the reason sentence (AI or template); the chips would only repeat it. */
function Reason({ s }: { s: Suggestion }) {
  const text = s.reasonText || s.reasons.join(", ");
  if (!text) return null;
  // Lista: one quiet line (two in Prosty, where text is large), the label stays visible.
  return (
    <p className="line-clamp-2 text-sm text-muted-foreground in-data-[preset=prosty]:line-clamp-none">
      <span className="font-bold text-primary">{pl.suggestion.whyTitle}</span> {text}
    </p>
  );
}
