/**
 * Polish formatting for dates, times and distances. Backend sends ISO strings
 * and numbers only (§20); every display string is built here.
 * Fixed time zone so server and browser render the same text (no hydration drift).
 */
const TZ = "Europe/Warsaw";

const dayFmt = new Intl.DateTimeFormat("pl-PL", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: TZ,
});
const timeFmt = new Intl.DateTimeFormat("pl-PL", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: TZ,
});
const ymdFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }); // YYYY-MM-DD

function dayDiff(date: Date, now: Date): number {
  const a = Date.parse(ymdFmt.format(date));
  const b = Date.parse(ymdFmt.format(now));
  return Math.round((a - b) / 86_400_000);
}

/**
 * „czwartek, 11 grudnia, 10:00”; with `now` also „dziś, 10:00” / „jutro, 15:00”.
 * `now` is explicit (pass it from the client after mount): reading the clock
 * during a prerender breaks the build under Cache Components.
 */
export function formatWhen(iso: string, now?: Date): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const time = timeFmt.format(d);
  if (!now) return `${dayFmt.format(d)}, ${time}`;
  const diff = dayDiff(d, now);
  if (diff === 0) return `dziś, ${time}`;
  if (diff === 1) return `jutro, ${time}`;
  return `${dayFmt.format(d)}, ${time}`;
}

/** „czwartek, 11 grudnia” (no time). */
export function formatDay(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : dayFmt.format(d);
}

const kmFmt = new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 1 });

/** „600 m od Ciebie” / „1,2 km od Ciebie” / „3 km od Ciebie” (no „3,0”). */
export function formatDistance(km: number): string {
  return km < 1
    ? `${Math.max(100, Math.round((km * 1000) / 100) * 100)} m od Ciebie`
    : `${kmFmt.format(km)} km od Ciebie`;
}

/** Minutes → „30 min” / „1 godz.” / „2 godz. 30 min”. */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m} min`;
  return m ? `${h} godz. ${m} min` : `${h} godz.`;
}
