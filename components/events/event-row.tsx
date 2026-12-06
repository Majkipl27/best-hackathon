import Link from "next/link";
import { cn } from "cn";
import { Clock, GraduationCap, MapPin } from "lucide-react";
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
 * Agenda date label: weekday over the day number over the month, a narrow column at the
 * start of the row (calendar-agenda style). No box, no fill. Decorative for screen readers:
 * the time line next to it carries the date in words.
 */
export function DateBlock({ iso, className }: { iso: string; className?: string }) {
  const d = dateBlock(iso);
  return (
    <div
      aria-hidden
      className={cn(
        "flex w-[3.25em] shrink-0 flex-col items-center self-start text-center leading-none",
        // In a narrow row (large text) the date becomes one line above the title.
        "@max-[15rem]:w-auto @max-[15rem]:flex-row @max-[15rem]:items-baseline @max-[15rem]:gap-1.5",
        className,
      )}
    >
      <span className="text-sm text-muted-foreground">{d.weekday}</span>
      <span className="pt-1 text-2xl font-bold text-(--color-action-primary) @max-[15rem]:pt-0 @max-[15rem]:text-xl">
        {d.day}
      </span>
      <span className="text-sm text-muted-foreground">{d.month}</span>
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
    <article className="@container relative min-w-0 rounded-(--radius-card) border-2 border-border bg-card p-4 hover:bg-(--color-surface-container-high) in-data-[font=3]:p-3 in-data-[preset=prosty]:in-data-[font=2]:p-3">
      <div className="flex min-w-0 gap-3 @max-[15rem]:flex-col @max-[15rem]:gap-1">
        <DateBlock iso={event.startsAt} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <H className="text-xl font-bold break-words">
            <Link
              href={`/wydarzenia/${event.id}`}
              className="flex min-h-(--tap) items-center after:absolute after:inset-0 after:rounded-(--radius-card) hover:underline hover:underline-offset-4"
            >
              {event.title}
            </Link>
          </H>
          <p className="flex items-baseline gap-1.5 [&>svg]:translate-y-[0.15em]">
            <Clock aria-hidden className="size-[1em] shrink-0 text-muted-foreground" />
            <span>{timeRange(event.startsAt, event.endsAt)}</span>
          </p>
          <p className="flex items-baseline gap-1.5 [&>svg]:translate-y-[0.15em]">
            <MapPin aria-hidden className="size-[1em] shrink-0 text-muted-foreground" />
            <span className="min-w-0 break-words">{event.placeName}</span>
          </p>
          {event.mySignup || full || event.seniorsTeach ? (
            <div className="flex flex-wrap gap-2 pt-1">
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
    </article>
  );
}
