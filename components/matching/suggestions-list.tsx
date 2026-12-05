"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { CalendarDays, HandHeart } from "lucide-react";

import { Card } from "@/components/app-chrome";
import { EmptyState, ErrorState, LoadingState, StatusMessage } from "@/components/states";
import { Button } from "@/components/ui/button";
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
        <ul className="flex flex-col border-t-(length:--line) border-border">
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
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <Button asChild className="flex-[1_1_auto] sm:flex-none">
                    <Link href={`/ogloszenia/${s.announcement.id}?pomoc=1`}>
                      <HandHeart aria-hidden />
                      <span>{pl.suggestion.helpCta}</span>
                    </Link>
                  </Button>
                  {/* Klarowny: one strong button per row; „Nie tym razem” is a quiet text button. */}
                  <Button
                    variant="ghost"
                    className="underline"
                    disabled={busy === s.id}
                    onClick={() => void dismiss(s)}
                  >
                    {pl.suggestion.notNow}
                  </Button>
                </div>
              </AnnouncementCard>
            ) : s.kind === "event" && s.event ? (
              <Card as="li" key={s.id}>
                <p className="flex items-center gap-2 font-bold text-muted-foreground">
                  <CalendarDays aria-hidden className="icon" />
                  {pl.suggestion.eventFrom(s.event.orgName)}
                </p>
                <CardH className="text-xl font-bold [overflow-wrap:anywhere]">
                  <Link
                    href={`/wydarzenia/${s.event.id}`}
                    className="inline-flex min-h-(--tap) max-w-full items-center hover:underline"
                  >
                    {s.event.title}
                  </Link>
                </CardH>
                <p>
                  {formatWhen(s.event.startsAt, now)} · {s.event.placeName}
                </p>
                <Reason s={s} />
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <Button asChild className="flex-[1_1_auto] sm:flex-none">
                    <Link href={`/wydarzenia/${s.event.id}`}>{pl.suggestion.eventCta}</Link>
                  </Button>
                  {/* Klarowny: one strong button per row; „Nie tym razem” is a quiet text button. */}
                  <Button
                    variant="ghost"
                    className="underline"
                    disabled={busy === s.id}
                    onClick={() => void dismiss(s)}
                  >
                    {pl.suggestion.notNow}
                  </Button>
                </div>
              </Card>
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
  return (
    <div className="flex flex-col gap-1 border-l-[5px] border-border py-1 pl-4">
      <p className="text-sm font-bold">{pl.suggestion.whyTitle}</p>
      <p>{text}</p>
    </div>
  );
}
