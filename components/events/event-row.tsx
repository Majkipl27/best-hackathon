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

/** Dateline column: weekday kicker, the day set large in the serif, month. Decorative for
 * screen readers (the time line below says it in words). */
export function DateBlock({ iso, className }: { iso: string; className?: string }) {
  const d = dateBlock(iso);
  return (
    <div
      aria-hidden
      className={cn(
        // Narrow screen at A++: one line above the title („PON. 7 gru”) instead of a column.
        "flex w-[3.25em] shrink-0 flex-col items-start self-start leading-none max-sm:in-data-[font=3]:w-auto max-sm:in-data-[font=3]:flex-row max-sm:in-data-[font=3]:items-baseline max-sm:in-data-[font=3]:gap-2",
        className,
      )}
    >
      <span className="kicker">{d.weekday}</span>
      <span className="dateline pt-1 text-3xl font-bold max-sm:in-data-[font=3]:pt-0 max-sm:in-data-[font=3]:text-xl">
        {d.day}
      </span>
      <span className="pt-1 text-sm text-muted-foreground">{d.month}</span>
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
    <article className="group rule-top relative flex min-w-0 gap-4 pt-4 pb-2 max-sm:in-data-[font=3]:flex-col max-sm:in-data-[font=3]:gap-1">
      <DateBlock iso={event.startsAt} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <H className="text-xl leading-snug">
          <Link
            href={`/wydarzenia/${event.id}`}
            className="flex min-h-(--tap) items-center decoration-(--warm) decoration-2 underline-offset-4 group-hover:underline after:absolute after:inset-0"
          >
            <span>
              {event.title}
              <ChevronRight
                aria-hidden
                className="ml-1 inline size-[0.9em] align-[-0.05em] text-(--warm)"
              />
            </span>
          </Link>
        </H>
        <p className="flex items-center gap-2">
          <Clock
            aria-hidden
            className="icon shrink-0 text-muted-foreground max-sm:in-data-[font=3]:size-[1em]"
          />
          <span className="dateline">{timeRange(event.startsAt, event.endsAt)}</span>
        </p>
        <p className="flex items-center gap-2">
          <MapPin
            aria-hidden
            className="icon shrink-0 text-muted-foreground max-sm:in-data-[font=3]:size-[1em]"
          />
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
    </article>
  );
}
