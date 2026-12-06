import Link from "next/link";
import { cn } from "cn";
import { ChevronRight, Clock, GraduationCap, MapPin } from "lucide-react";
import { StatusBadge } from "@/components/status-badge";
import { pl } from "@/lib/copy/pl";
import type { EventItem } from "@/lib/types";

import { dateBlock, timeRange } from "./format";

const t = pl.events;

/** Status of my sign-up in plain words, icon + text (never colour alone). */
export function MySignupBadge({ signup }: { signup: EventItem["mySignup"] }) {
  if (!signup) return null;
  if (signup.role === "helper") return <StatusBadge tone="active">{t.signedUpHelper}</StatusBadge>;
  if (signup.status === "waitlist") return <StatusBadge tone="waiting">{t.waitlist}</StatusBadge>;
  return <StatusBadge tone="done">{t.signedUp}</StatusBadge>;
}

/**
 * Date at the start of an event row (Lista): weekday and month small, the day number large
 * in the tint. No filled block. Decorative for screen readers (the row says the time).
 */
export function DateBlock({ iso, className }: { iso: string; className?: string }) {
  const d = dateBlock(iso);
  return (
    <div
      aria-hidden
      className={cn(
        "flex w-[3.25em] shrink-0 flex-col items-center self-start text-center leading-none",
        /* Prosty on a phone: one line „pon. 7 gru” above the title, the row gets full width. */
        "max-sm:in-data-[preset=prosty]:w-auto max-sm:in-data-[preset=prosty]:flex-row max-sm:in-data-[preset=prosty]:items-baseline max-sm:in-data-[preset=prosty]:gap-1.5",
        className,
      )}
    >
      <span className="text-xs font-bold text-muted-foreground">{d.weekday}</span>
      <span className="py-0.5 text-[1.75rem] font-bold text-primary max-sm:in-data-[preset=prosty]:text-xl">
        {d.day}
      </span>
      <span className="text-xs text-muted-foreground">{d.month}</span>
    </div>
  );
}

/**
 * One event in a list: date block, title (the link; the whole row is clickable through it),
 * time, place, and only the badges that matter (my sign-up, full, „Seniorzy uczą”).
 */
export function EventRow({
  event,
  headingLevel = 3,
}: {
  event: EventItem;
  headingLevel?: 2 | 3 | 4;
}) {
  const H = `h${headingLevel}` as const;
  const full = event.spotsLeft === 0 && !event.mySignup;
  return (
    <article className="relative flex min-w-0 items-center gap-2 px-(--row-pad-x) py-(--row-pad-y) hover:bg-[color-mix(in_oklab,var(--surface),var(--text)_4%)] active:bg-[color-mix(in_oklab,var(--surface),var(--text)_9%)]">
      {/* Prosty on a phone: the date sits on one line above the title; the chevron stays. */}
      <div className="flex min-w-0 flex-1 items-center gap-3 max-sm:in-data-[preset=prosty]:flex-col max-sm:in-data-[preset=prosty]:items-start max-sm:in-data-[preset=prosty]:gap-1">
        <DateBlock iso={event.startsAt} />
        <div className="flex w-full min-w-0 flex-1 flex-col gap-0.5">
          <H className="text-lg leading-snug font-bold [hyphens:manual]">
            <Link
              href={`/wydarzenia/${event.id}`}
              className="flex min-h-(--tap) items-center after:absolute after:inset-0 hover:underline hover:underline-offset-4"
            >
              {event.title}
            </Link>
          </H>
          {/* Time and place, one line each with their icons (as before the refresh). */}
          <p className="flex items-center gap-2 text-sm in-data-[preset=prosty]:text-base">
            <Clock aria-hidden className="icon shrink-0 text-muted-foreground" />
            <span>{timeRange(event.startsAt, event.endsAt)}</span>
          </p>
          <p className="flex items-center gap-2 text-sm text-muted-foreground in-data-[preset=prosty]:text-base">
            <MapPin aria-hidden className="icon shrink-0" />
            <span className="min-w-0 break-words">{event.placeName}</span>
          </p>
          {event.mySignup || full || event.seniorsTeach ? (
            <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1">
              <MySignupBadge signup={event.mySignup} />
              {full ? <StatusBadge tone="off">{t.spotsLeft(0)}</StatusBadge> : null}
              {event.seniorsTeach ? (
                <StatusBadge tone="active" icon={GraduationCap}>
                  {t.seniorsTeach}
                </StatusBadge>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
      {/* Prosty on a phone: the chevron sits on the date line, so title, time and place get the
          whole width. */}
      <ChevronRight
        aria-hidden
        className="icon shrink-0 text-muted-foreground max-sm:in-data-[preset=prosty]:absolute max-sm:in-data-[preset=prosty]:top-(--row-pad-y) max-sm:in-data-[preset=prosty]:right-(--row-pad-x)"
      />
    </article>
  );
}
