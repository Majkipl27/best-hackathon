import type { WorkingHours } from "@/db/schema";

/**
 * Working-hours arithmetic in Polish local time (Europe/Warsaw), PROJECT.md §5.2 / §10:
 * „Ktoś zadzwoni najpóźniej {jutro / w poniedziałek}”, 24/7 lines first outside working hours.
 * Pure functions, no DB: unit-tested in hours.test.ts.
 */

export const TIME_ZONE = "Europe/Warsaw";

type Day = "sun" | "mon" | "tue" | "wed" | "thu" | "fri" | "sat";

/** Used when an organization has no working hours on file, and for „office hours” in general. */
export const DEFAULT_WORKING_HOURS: WorkingHours = {
  mon: ["09:00", "17:00"],
  tue: ["09:00", "17:00"],
  wed: ["09:00", "17:00"],
  thu: ["09:00", "17:00"],
  fri: ["09:00", "17:00"],
  sat: null,
  sun: null,
};

const parts = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Local weekday and minutes since local midnight. */
function local(d: Date): { day: Day; minutes: number } {
  const p = Object.fromEntries(parts.formatToParts(d).map((x) => [x.type, x.value]));
  const day = p.weekday.toLowerCase().slice(0, 3) as Day;
  return { day, minutes: Number(p.hour) * 60 + Number(p.minute) };
}

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

function hoursOn(day: Day, hours: WorkingHours): [number, number] | null {
  const span = hours[day];
  return span ? [toMinutes(span[0]), toMinutes(span[1])] : null;
}

export function isWorkingTime(d: Date, hours: WorkingHours = DEFAULT_WORKING_HOURS): boolean {
  const { day, minutes } = local(d);
  const span = hoursOn(day, hours);
  return !!span && minutes >= span[0] && minutes < span[1];
}

/**
 * Deadline for a call-back: `from + responseHours`; if that lands outside working hours, it
 * moves to the end of the next working period (Friday 18:00 + 24 h → Monday closing time).
 */
export function responseDeadline(
  from: Date,
  responseHours: number,
  hours: WorkingHours | null | undefined,
): Date {
  const wh = hours && Object.values(hours).some(Boolean) ? hours : DEFAULT_WORKING_HOURS;
  const due = new Date(from.getTime() + responseHours * 3_600_000);
  if (isWorkingTime(due, wh)) return due;
  // Walk forward in 15-minute steps (max 14 days) to the next working period, then to its end.
  const step = 15 * 60_000;
  let t = due.getTime();
  const limit = t + 14 * 86_400_000;
  while (t < limit && !isWorkingTime(new Date(t), wh)) t += step;
  while (t < limit && isWorkingTime(new Date(t + step), wh)) t += step;
  if (t >= limit) return due; // no working hours at all: keep the plain deadline
  // t is the last 15-minute slot inside the period: round up to its closing minute.
  const { day } = local(new Date(t));
  const span = hoursOn(day, wh)!;
  const { minutes } = local(new Date(t));
  return new Date(Math.floor(t / 60_000) * 60_000 + (span[1] - minutes) * 60_000);
}
