import Link from "next/link";
import { cn } from "cn";
import { ChevronRight, Clock, MapPin, Phone, TriangleExclamationPoint } from "lucide-react";

import { CategoryChip } from "@/components/category";
import { StatusBadge } from "@/components/status-badge";
import { pl } from "@/lib/copy/pl";
import { formatDistance, formatWhen } from "@/lib/copy/format";
import type { Announcement, HelpCategory } from "@/lib/types";

import { ANNOUNCEMENT_TONE } from "./status";

/** „czwartek, 11 grudnia, 10:00” from startsAt, else the senior's own words („jutro rano”). */
export function announcementWhen(a: Announcement, now?: Date) {
  return a.startsAt ? formatWhen(a.startsAt, now) : a.whenText;
}

/** Where: distance for volunteers, „Przez telefon” when that is enough. */
export function AnnouncementFacts({
  a,
  now,
  showDistance,
  compact = false,
}: {
  a: Announcement;
  now?: Date;
  showDistance: boolean;
  /** One quiet line in list rows (Lista); full list with icons on the details screen. */
  compact?: boolean;
}) {
  const when = announcementWhen(a, now);
  const phoneOnly = a.mode.length === 1 && a.mode[0] === "phone";
  return (
    <ul
      className={cn(
        compact
          ? "flex flex-wrap gap-x-3 gap-y-0.5 text-sm text-muted-foreground [&_svg]:size-[1.05em] [&>li]:items-center [&>li]:gap-1"
          : "flex flex-col gap-1 text-base",
      )}
    >
      {when ? (
        <li className="flex items-start gap-2">
          <Clock aria-hidden className="icon mt-0.5 text-muted-foreground" />
          <span>{when}</span>
        </li>
      ) : null}
      {showDistance && !phoneOnly && a.distanceKm != null ? (
        <li className="flex items-start gap-2">
          <MapPin aria-hidden className="icon mt-0.5 text-muted-foreground" />
          <span>
            {formatDistance(a.distanceKm)}
            {a.district ? ` · ${a.district}` : null}
          </span>
        </li>
      ) : null}
      {a.mode.includes("phone") ? (
        <li className="flex items-start gap-2">
          <Phone aria-hidden className="icon mt-0.5 text-muted-foreground" />
          <span>
            {phoneOnly
              ? pl.announcement.modes.phone
              : a.mode.map((m) => pl.announcement.modes[m]).join(" albo ")}
          </span>
        </li>
      ) : null}
      {a.urgency !== "normal" ? (
        <li className="flex items-start gap-2 font-bold">
          <TriangleExclamationPoint aria-hidden className="icon mt-0.5 text-(--danger)" />
          <span>{pl.announcement.urgency[a.urgency]}</span>
        </li>
      ) : null}
    </ul>
  );
}

/**
 * One announcement in a list. `viewer` decides what shows: the senior sees the status,
 * a volunteer sees who asks and how far it is. The title links to the details.
 */
export function AnnouncementCard({
  a,
  category,
  viewer,
  now,
  href = `/ogloszenia/${a.id}`,
  children,
  as = "li",
  headingLevel = 3,
  className,
}: {
  a: Announcement;
  category: HelpCategory | undefined;
  viewer: "owner" | "helper";
  now?: Date;
  href?: string;
  children?: React.ReactNode;
  as?: "li" | "article" | "div";
  /** Card title level under the surrounding heading (3 under an h2 section). */
  headingLevel?: 2 | 3 | 4;
  className?: string;
}) {
  const H = `h${headingLevel}` as const;
  // Lista: a list row, not a card. Category as a small icon square + caption, the title,
  // who asks (volunteers) or the status (the senior), then one quiet line of facts.
  const Comp = as;
  return (
    <Comp
      className={cn("flex min-w-0 flex-col gap-2 px-(--row-pad-x) py-(--row-pad-y)", className)}
    >
      <div className="flex min-w-0 items-start gap-3">
        {category ? (
          <CategoryChip
            categoryId={a.categoryId}
            name=""
            icon={category.icon}
            size="lg"
            className="mt-1 shrink-0 max-sm:in-data-[font=3]:hidden"
          />
        ) : null}
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="flex flex-wrap items-center justify-between gap-x-3">
            {category ? (
              <span className="text-xs font-bold text-muted-foreground">{category.namePl}</span>
            ) : (
              <span />
            )}
            {viewer === "owner" ? (
              <StatusBadge tone={ANNOUNCEMENT_TONE[a.status]}>
                {pl.announcement.status[a.status]}
              </StatusBadge>
            ) : null}
          </div>
          <H className="text-lg leading-snug font-bold [overflow-wrap:anywhere]">
            <Link
              href={href}
              className="inline-flex min-h-(--tap) max-w-full items-center gap-1 underline-offset-4 hover:underline active:opacity-75"
            >
              <span>{a.title}</span>
              <ChevronRight aria-hidden className="size-[1.1em] shrink-0 text-muted-foreground" />
            </Link>
          </H>
          {viewer === "helper" ? (
            <p className="text-sm">
              <span className="font-bold">{pl.suggestion.from(a.seniorFirstName)}</span>
              {a.addressForm ? (
                <span className="text-muted-foreground">
                  {" · "}
                  {pl.connection.addressAs(a.addressForm)}
                </span>
              ) : null}
            </p>
          ) : null}
          <AnnouncementFacts a={a} now={now} showDistance={viewer === "helper"} compact />
        </div>
      </div>
      {children ? (
        <div className="flex min-w-0 flex-col gap-2 sm:pl-[3.25rem]">{children}</div>
      ) : null}
    </Comp>
  );
}
