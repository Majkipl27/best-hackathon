"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";
import { cn } from "cn";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { getEvents } from "@/lib/api/events";
import { pl } from "@/lib/copy/pl";
import type { EventItem } from "@/lib/types";

import { isSignedOut } from "./errors";
import { EventRow } from "./event-row";
import { SignInLink } from "./events-list";
import { useNow } from "./use-now";

const t = pl.events;
const TZ = "Europe/Warsaw";
const ymdFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }); // YYYY-MM-DD
const monthFmt = new Intl.DateTimeFormat("pl-PL", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const dayFmt = new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "long", timeZone: "UTC" });

/** „Poniedziałek, 7 grudnia (dziś)” for a „YYYY-MM-DD” key. */
function dayTitle(k: string, todayKey: string) {
  const d = new Date(`${k}T12:00:00Z`);
  const name = `${t.weekdaysLong[(d.getUTCDay() + 6) % 7]}, ${dayFmt.format(d)}`;
  return k === todayKey ? `${name} (${t.today})` : name;
}

/** A calendar month as [year, month 0–11]; days are plain UTC dates keyed „YYYY-MM-DD”. */
type Month = { y: number; m: number };

const key = (d: Date) => d.toISOString().slice(0, 10);
const addMonths = ({ y, m }: Month, n: number): Month => {
  const d = new Date(Date.UTC(y, m + n, 1));
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() };
};

/** Weeks Monday → Sunday covering the month; days outside the month are null. */
function weeksOf({ y, m }: Month): (Date | null)[][] {
  const first = new Date(Date.UTC(y, m, 1));
  const lead = (first.getUTCDay() + 6) % 7; // Monday = 0
  const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const cells: (Date | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: days }, (_, i) => new Date(Date.UTC(y, m, i + 1))),
  ];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
}

function MonthGrid({
  month,
  byDay,
  todayKey,
  selected,
  onSelect,
}: {
  month: Month;
  byDay: Map<string, EventItem[]>;
  todayKey: string;
  selected: string | null;
  onSelect: (k: string) => void;
}) {
  return (
    <table className="w-full table-fixed border-collapse text-center">
      <caption className="sr-only">
        {monthFmt.format(new Date(Date.UTC(month.y, month.m, 1)))}
      </caption>
      <thead>
        <tr>
          {t.weekdaysShort.map((d, i) => (
            <th key={d} scope="col" abbr={t.weekdaysLong[i]} className="pb-2 text-sm font-bold">
              {d}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {weeksOf(month).map((week, w) => (
          <tr key={w}>
            {week.map((day, i) => {
              if (!day) return <td key={i} />;
              const k = key(day);
              const n = byDay.get(k)?.length ?? 0;
              const label = t.dayLabel(
                `${t.weekdaysLong[i]}, ${dayFmt.format(day)}${k === todayKey ? ` (${t.today})` : ""}`,
                n ? t.dayCount(n) : null,
              );
              const isToday = k === todayKey;
              return (
                <td key={i} className="p-0.5">
                  {n ? (
                    <button
                      type="button"
                      aria-label={label}
                      aria-pressed={selected === k}
                      onClick={() => onSelect(k)}
                      className={cn(
                        "flex min-h-(--tap) w-full flex-col items-center justify-center rounded-(--radius-sm) border-2 font-bold",
                        "border-(--color-control-edge) bg-(--color-action-tonal) text-(--color-on-action-tonal) hover:bg-[color-mix(in_oklab,var(--color-action-tonal),var(--text)_8%)]",
                        "aria-pressed:bg-(--color-action-primary) aria-pressed:text-(--color-on-action-primary)",
                      )}
                    >
                      <span className={cn(isToday && "underline decoration-2 underline-offset-4")}>
                        {day.getUTCDate()}
                      </span>
                      <span aria-hidden className="flex gap-0.5 pb-0.5">
                        {Array.from({ length: Math.min(n, 3) }, (_, j) => (
                          <span key={j} className="size-1.5 rounded-full bg-current" />
                        ))}
                      </span>
                    </button>
                  ) : (
                    <span
                      aria-label={label}
                      className={cn(
                        "flex min-h-(--tap) items-center justify-center text-muted-foreground",
                        isToday &&
                          "font-bold text-foreground underline decoration-2 underline-offset-4",
                      )}
                    >
                      {day.getUTCDate()}
                    </span>
                  )}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * Month calendar (§16 #2 stretch): days with events are big buttons with dots; tapping one lists
 * that day's events under the grid. Month arrows load that month. Same data as the list.
 */
export function EventsCalendar() {
  const now = useNow();
  const [offset, setOffset] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);

  const todayKey = now ? ymdFmt.format(now) : "";
  const month = useMemo<Month | null>(() => {
    if (!now) return null;
    const [y, m] = ymdFmt.format(now).split("-").map(Number);
    return addMonths({ y, m: m - 1 }, offset);
  }, [now, offset]);

  // A day of margin on both sides covers the Warsaw/UTC shift; the grid filters by local day.
  const range = month
    ? {
        from: new Date(Date.UTC(month.y, month.m, 0)).toISOString(),
        to: new Date(Date.UTC(month.y, month.m + 1, 2)).toISOString(),
      }
    : null;
  const { data, error, isLoading, mutate } = useSWR(
    range ? ["/api/events", range.from, range.to] : null,
    () => getEvents(range!),
  );

  const byDay = useMemo(() => {
    const map = new Map<string, EventItem[]>();
    for (const e of data ?? []) {
      const k = ymdFmt.format(new Date(e.startsAt));
      map.set(k, [...(map.get(k) ?? []), e]);
    }
    return map;
  }, [data]);

  if (error) {
    return isSignedOut(error) ? (
      <EmptyState title={t.signInFirst} action={<SignInLink />} />
    ) : (
      <ErrorState onRetry={() => mutate()} />
    );
  }
  if (!month) return <LoadingState />;

  const prefix = `${month.y}-${String(month.m + 1).padStart(2, "0")}-`;
  const daysWithEvents = [...byDay.keys()].filter((k) => k.startsWith(prefix)).sort();
  // Default selection: today if something is on, else the first upcoming day with events.
  const selected =
    picked && byDay.has(picked) && picked.startsWith(prefix)
      ? picked
      : (daysWithEvents.find((k) => k >= todayKey) ?? daysWithEvents[0] ?? null);
  const selectedEvents = selected ? (byDay.get(selected) ?? []) : [];
  const monthName = monthFmt.format(new Date(Date.UTC(month.y, month.m, 1)));

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <h2 aria-live="polite" className="text-2xl font-bold first-letter:uppercase">
          {monthName}
        </h2>
        <div className="flex flex-wrap gap-2 [&>*]:flex-[1_1_9em]">
          <Button
            variant="secondary"
            onClick={() => {
              setOffset((o) => o - 1);
              setPicked(null);
            }}
          >
            <ChevronLeft aria-hidden />
            {t.prevMonth}
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setOffset((o) => o + 1);
              setPicked(null);
            }}
          >
            {t.nextMonth}
            <ChevronRight aria-hidden />
          </Button>
        </div>
      </div>

      {isLoading || !data ? (
        <LoadingState />
      ) : (
        <div className="@container">
          {daysWithEvents.length === 0 ? (
            <p className="text-muted-foreground">{t.monthEmpty}</p>
          ) : null}
          {/* Narrow (phone with large text, Prosty): every day with events, in order, no grid. */}
          <ol className="flex flex-col gap-6 @min-[19rem]:hidden">
            {daysWithEvents.map((k) => (
              <li key={k} className="flex flex-col gap-3">
                <h3 className="text-xl font-bold first-letter:uppercase">
                  {dayTitle(k, todayKey)}
                </h3>
                <ul className="flex flex-col border-t-(length:--line) border-(--color-outline-variant)">
                  {(byDay.get(k) ?? []).map((e) => (
                    <li key={e.id}>
                      <EventRow event={e} headingLevel={4} />
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
          {/* Wide enough for 7 tap-sized columns: the month grid + the picked day's events. */}
          <div className="hidden flex-col gap-5 @min-[19rem]:flex">
            <MonthGrid
              month={month}
              byDay={byDay}
              todayKey={todayKey}
              selected={selected}
              onSelect={setPicked}
            />
            {selected ? (
              <section aria-labelledby="day-title" className="flex flex-col gap-3">
                <h3 id="day-title" className="text-xl font-bold first-letter:uppercase">
                  {dayTitle(selected, todayKey)}
                </h3>
                <ul aria-live="polite" className="flex flex-col gap-3">
                  {selectedEvents.map((e) => (
                    <li key={e.id}>
                      <EventRow event={e} headingLevel={4} />
                    </li>
                  ))}
                </ul>
              </section>
            ) : daysWithEvents.length ? (
              <p className="text-muted-foreground">{t.pickDay}</p>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
