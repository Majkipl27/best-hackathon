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

/** Date column: weekday, big day number, month — plain text, no box (Klarowny). Decorative for
 *  screen readers (the time line below carries the date). */
export function DateBlock({ iso, className }: { iso: string; className?: string }) {
  const d = dateBlock(iso);
  return (
    <div
      aria-hidden
      className={cn(
        "flex w-[3.25em] shrink-0 flex-col items-center self-start text-center leading-tight",
        // A narrow row (phone + big text): the date becomes one line above the title.
        "@max-[20em]/event:w-auto @max-[20em]/event:flex-row @max-[20em]/event:items-baseline @max-[20em]/event:gap-2",
        className,
      )}
    >
      <span className="text-sm font-bold">{d.weekday}</span>
      <span className="text-2xl font-bold @max-[20em]/event:text-lg">{d.day}</span>
      <span className="text-sm">{d.month}</span>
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
    <article className="@container/event relative border-b-(length:--line) border-border hover:bg-muted">
      <div className="flex min-w-0 gap-4 py-4 @max-[20em]/event:flex-col @max-[20em]/event:gap-1">
        <DateBlock iso={event.startsAt} />
        <div className="flex min-w-0 flex-[1_1_11em] flex-col gap-1 @max-[20em]/event:flex-auto">
          <H className="text-xl font-bold break-words">
            <Link
              href={`/wydarzenia/${event.id}`}
              className="flex min-h-(--tap) items-center text-primary underline decoration-[0.06em] underline-offset-[0.18em] after:absolute after:inset-0"
            >
              {event.title}
            </Link>
          </H>
          <p className="flex items-center gap-2">
            <Clock aria-hidden className="icon shrink-0 text-muted-foreground" />
            <span>{timeRange(event.startsAt, event.endsAt)}</span>
          </p>
          <p className="flex items-center gap-2">
            <MapPin aria-hidden className="icon shrink-0 text-muted-foreground" />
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
