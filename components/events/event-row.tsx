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

/** Torn-off calendar page: weekday, day number, month. Decorative for screen readers. */
export function DateBlock({ iso, className }: { iso: string; className?: string }) {
  const d = dateBlock(iso);
  return (
    <div
      aria-hidden
      className={cn(
        "flex w-[4.5em] shrink-0 flex-col items-center self-start overflow-hidden rounded-(--radius) border-2 border-(--warm) bg-card text-center leading-tight",
        className,
      )}
    >
      <span className="w-full bg-(--warm) px-1 py-0.5 text-sm font-bold text-(--on-warm)">
        {d.weekday}
      </span>
      <span className="pt-1 text-3xl font-bold">{d.day}</span>
      <span className="pb-1 text-sm">{d.month}</span>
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
    <article className="relative flex min-w-0 flex-wrap gap-4 rounded-(--radius) border-2 border-border bg-card p-4 shadow-(--shadow-card) hover:border-input">
      <DateBlock iso={event.startsAt} />
      <div className="flex min-w-0 flex-[1_1_11em] flex-col gap-1">
        <H className="text-xl font-bold break-words hyphens-auto">
          <Link
            href={`/wydarzenia/${event.id}`}
            className="flex min-h-(--tap) items-center after:absolute after:inset-0 after:rounded-(--radius) hover:underline hover:underline-offset-4"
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
    </article>
  );
}
