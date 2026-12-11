/**
 * Calendar days for the analytics route.
 *
 * The database does the bucketing now. All the route needs is today's date in
 * the dashboard's timezone, to turn "last 30 days" into a from/to pair, and a
 * check that a timezone name is real before it reaches SQL.
 *
 * Intl.DateTimeFormat is the whole implementation. It knows every DST
 * transition. The 'en-CA' locale formats as YYYY-MM-DD, which is the key format
 * we want and sorts as text.
 */

const DAY_MS = 86_400_000;

export function isValidTimeZone(timeZone) {
  if (typeof timeZone !== "string" || !timeZone) return false;
  try {
    new Intl.DateTimeFormat("en-CA", { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** "2026-08-11": the calendar day containing `instant` in `timeZone`. */
export function dayKey(instant, timeZone) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant instanceof Date ? instant : new Date(instant));
}

/** Days since the epoch for a "YYYY-MM-DD" key. */
export function dayIndex(key) {
  return Math.floor(Date.parse(`${key}T00:00:00Z`) / DAY_MS);
}

/** Inverse of dayIndex. */
export function keyFromIndex(index) {
  return new Date(index * DAY_MS).toISOString().slice(0, 10);
}

/** The inclusive range of `days` days ending today in `timeZone`. */
export function trailingRange(days, timeZone, now = new Date()) {
  const to = dayKey(now, timeZone);
  return { from: keyFromIndex(dayIndex(to) - (days - 1)), to };
}
