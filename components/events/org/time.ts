/**
 * Wall-clock time in Gliwice (Europe/Warsaw) ⇄ ISO, for the event form's date and time fields.
 * Pure functions; the browser's own time zone doesn't matter.
 */
const TZ = "Europe/Warsaw";
const parts = new Intl.DateTimeFormat("en-GB", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function wall(d: Date) {
  const p = Object.fromEntries(parts.formatToParts(d).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}

/** „2026-12-08” + „10:00” in Warsaw → ISO (handles the summer/winter offset). */
export function warsawToIso(date: string, time: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const t = /^(\d{2}):(\d{2})$/.exec(time);
  if (!m || !t) return null;
  const asUtc = Date.UTC(+m[1], +m[2] - 1, +m[3], +t[1], +t[2]);
  // What Warsaw shows at that UTC instant tells us the offset; one correction is enough.
  const shown = wall(new Date(asUtc));
  const [sy, sm, sd] = shown.date.split("-").map(Number);
  const [sh, smin] = shown.time.split(":").map(Number);
  const offset = Date.UTC(sy, sm - 1, sd, sh, smin) - asUtc;
  return new Date(asUtc - offset).toISOString();
}

/** ISO → { date: „2026-12-08”, time: „10:00” } in Warsaw. */
export function isoToWarsaw(iso: string) {
  return wall(new Date(iso));
}
