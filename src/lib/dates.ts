// Calendar-day math in the device's local time zone (e.g. Europe/Berlin).
// A "learning day" starts at `dayStartsAtHour` (default 4:00), so 1:30 at night
// still belongs to the previous day.

const DAY_MS = 24 * 60 * 60 * 1000;

/** Timestamp of the start of the learning day that contains `now`. */
export function learningDayStart(now: number, dayStartsAtHour: number): number {
  const d = new Date(now);
  if (d.getHours() < dayStartsAtHour) d.setDate(d.getDate() - 1);
  d.setHours(dayStartsAtHour, 0, 0, 0);
  return d.getTime();
}

/** Add calendar days (safe across daylight-saving changes). */
export function addDays(ts: number, days: number): number {
  const d = new Date(ts);
  const hours = d.getHours();
  d.setDate(d.getDate() + days);
  d.setHours(hours, d.getMinutes(), 0, 0);
  return d.getTime();
}

/** "YYYY-MM-DD" of the learning day that contains `now`. */
export function learningDayKey(now: number, dayStartsAtHour: number): string {
  const d = new Date(learningDayStart(now, dayStartsAtHour));
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Whole learning days between two timestamps (b - a). */
export function daysBetween(a: number, b: number, dayStartsAtHour: number): number {
  const sa = learningDayStart(a, dayStartsAtHour);
  const sb = learningDayStart(b, dayStartsAtHour);
  return Math.round((sb - sa) / DAY_MS);
}

export function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString("de-DE", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}
