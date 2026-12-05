/** Event-specific date bits (Europe/Warsaw, same as lib/copy/format.ts). */
const TZ = "Europe/Warsaw";

const dayNum = new Intl.DateTimeFormat("pl-PL", { day: "numeric", timeZone: TZ });
const weekdayShort = new Intl.DateTimeFormat("pl-PL", { weekday: "short", timeZone: TZ });
const monthShort = new Intl.DateTimeFormat("pl-PL", { month: "short", timeZone: TZ });
const time = new Intl.DateTimeFormat("pl-PL", { hour: "2-digit", minute: "2-digit", timeZone: TZ });

/** Pieces for the date block on the left of an event row: „12” / „śr.” / „gru”. */
export function dateBlock(iso: string) {
  const d = new Date(iso);
  return { day: dayNum.format(d), weekday: weekdayShort.format(d), month: monthShort.format(d) };
}

/** „11:00–13:00” */
export function timeRange(startIso: string, endIso: string) {
  return `${time.format(new Date(startIso))}–${time.format(new Date(endIso))}`;
}

/** „13:00” */
export function clock(iso: string) {
  return time.format(new Date(iso));
}

const WEEK_MS = 7 * 86_400_000;

/** „Ten tydzień” = starts within the next 7 days (more useful than the calendar week). */
export function isThisWeek(startIso: string, now: Date) {
  return new Date(startIso).getTime() - now.getTime() < WEEK_MS;
}
