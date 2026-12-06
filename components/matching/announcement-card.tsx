import Link from "next/link";
import { cn } from "cn";
import { ChevronRight, Clock, MapPin, Phone, TriangleExclamationPoint } from "lucide-react";

import { Card } from "@/components/app-chrome";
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
}: {
  a: Announcement;
  now?: Date;
  showDistance: boolean;
}) {
  const when = announcementWhen(a, now);
  const phoneOnly = a.mode.length === 1 && a.mode[0] === "phone";
  return (
    <ul className="flex flex-col gap-1 text-base">
      {when ? (
        <li className="flex items-start gap-2">
          <Clock aria-hidden className="icon mt-0.5 text-muted-foreground" />
          <span className="dateline">{when}</span>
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
  return (
    <Card as={as} className={cn("gap-3", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {category ? (
          <CategoryChip
            categoryId={a.categoryId}
            name={category.namePl}
            icon={category.icon}
            className="max-w-full"
          />
        ) : (
          <span />
        )}
        {viewer === "owner" ? (
          <StatusBadge tone={ANNOUNCEMENT_TONE[a.status]}>
            {pl.announcement.status[a.status]}
          </StatusBadge>
        ) : null}
      </div>
      <H className="-mt-1 text-xl leading-snug">
        <Link
          href={href}
          className="inline-flex min-h-(--tap) max-w-full items-center decoration-(--warm) decoration-2 underline-offset-4 hover:underline"
        >
          <span>
            {a.title}
            <ChevronRight
              aria-hidden
              className="ml-1 inline size-[0.9em] align-[-0.05em] text-(--warm)"
            />
          </span>
        </Link>
      </H>
      {viewer === "helper" ? (
        <div>
          <p className="font-bold">{pl.suggestion.from(a.seniorFirstName)}</p>
          {a.addressForm ? (
            <p className="text-muted-foreground">{pl.connection.addressAs(a.addressForm)}</p>
          ) : null}
        </div>
      ) : null}
      <AnnouncementFacts a={a} now={now} showDistance={viewer === "helper"} />
      {children}
    </Card>
  );
}
