/** Formatters for the admin console. Colors live in app/admin/admin.css. */

/** What a number shows when there is nothing to divide by. Never "0%". */
export const NO_DATA = "no data";

const COMPACT = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const FULL = new Intl.NumberFormat("en-US");

const missing = (value) => value == null || !Number.isFinite(Number(value));

/** Axis ticks and anywhere space is tight: 41022 becomes "41K". */
export const compact = (value) => (missing(value) ? NO_DATA : COMPACT.format(value));

/** Headline numbers, where every digit is the point: "41,022". */
export const num = (value) => (missing(value) ? NO_DATA : FULL.format(value));

/** Ratios arrive as 0..1. A null ratio had an empty denominator. */
export const pct = (value, places = 1) =>
  missing(value) ? NO_DATA : `${(Number(value) * 100).toFixed(places)}%`;

export const dec = (value, places = 1) =>
  missing(value) ? NO_DATA : Number(value).toFixed(places);

/** An average: whole from 10 up, one decimal below, where it matters. */
export const avg = (value) => (Number(value) >= 10 ? num(Math.round(value)) : dec(value, 1));

/** Axis tick for a 0..1 ratio. */
export const pctTick = (value) => `${Math.round(value * 100)}%`;

/**
 * Axis label for a day key.
 *
 * Formats in UTC on purpose. The database buckets days in the dashboard's
 * timezone and sends "2026-08-11"; the client parses that as UTC midnight, so
 * reading it back in UTC returns the same calendar day. Local time here would
 * shift every label by the viewer's offset.
 */
const DAY_LABEL = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "short",
  day: "numeric",
});
export const dayLabel = (date) =>
  date instanceof Date ? DAY_LABEL.format(date) : String(date);

/** Day key to Date. See dayLabel for why this is UTC midnight. */
export const parseDay = (key) => new Date(`${key}T00:00:00Z`);

/** "+32%" or "−32%". A Unicode minus keeps digits aligned. */
export const delta = (value) => {
  if (missing(value)) return NO_DATA;
  const rounded = Number(Number(value).toFixed(1));
  if (rounded === 0) return "no change";
  return rounded > 0 ? `+${rounded}%` : `−${Math.abs(rounded)}%`;
};

/** Percent change from `prev` to `value`, or null when prev is 0 or missing. */
export const change = (value, prev) =>
  missing(value) || missing(prev) || Number(prev) === 0
    ? null
    : ((Number(value) - Number(prev)) / Number(prev)) * 100;

export const relativeTime = (iso, nowMs = Date.now()) => {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return NO_DATA;
  const seconds = Math.max(0, Math.round((nowMs - then) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  return `${Math.round(minutes / 60)}h ago`;
};

/** Local hour 0..23 as "7 pm". */
export const hourLabel = (h) => `${h % 12 || 12} ${h < 12 ? "am" : "pm"}`;

/** A ratio in words people use: 0.12 becomes "1 in 8". */
export const oneIn = (rate) => (missing(rate) || rate <= 0 ? null : `1 in ${Math.round(1 / rate)}`);
