"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { avg, compact, dayLabel, dec, hourLabel, num, parseDay, pct } from "./format";

/**
 * Every chart in the admin console, drawn with plain HTML and SVG.
 *
 * Marks take their color from the card they sit on: ink on white, mint and
 * lavender cards, mint or lavender on ink. Stripes always mean "not finished"
 * or "the part that is missing", see app/admin/admin.css.
 */

/** Rounds an axis top up to a clean number whose half is clean too. */
function niceMax(value) {
  if (!(value > 0)) return 2;
  const power = 10 ** Math.floor(Math.log10(value));
  const steps = power === 1 ? [2, 4, 6, 8, 10] : [1, 2, 3, 4, 5, 6, 8, 10];
  return steps.find((step) => step * power >= value * 0.9999) * power;
}

/** About `count` evenly spread indexes out of `n`, both ends included. */
function spread(n, count) {
  if (n <= count) return Array.from({ length: n }, (_, i) => i);
  return Array.from({ length: count }, (_, i) => Math.round((i * (n - 1)) / (count - 1)));
}

/** Index under the pointer, or moved with the arrow keys. */
function useActive(n) {
  const [active, setActive] = useState(null);
  const onKeyDown = (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (step) {
      e.preventDefault();
      setActive((i) => Math.max(0, Math.min(n - 1, (i ?? (step > 0 ? -1 : n)) + step)));
    }
    if (e.key === "Escape") setActive(null);
  };
  // A new range can have fewer points than the index left behind.
  const safe = active != null && active < n ? active : null;
  return [safe, setActive, { tabIndex: 0, onKeyDown, onBlur: () => setActive(null) }];
}

function Tip({ at, children }) {
  const shift = at < 0.15 ? "0" : at > 0.85 ? "-100%" : "-50%";
  return (
    <div
      role="status"
      className="pointer-events-none absolute top-0 z-10 whitespace-nowrap rounded-xl border border-[var(--line)] bg-white px-3 py-1.5 text-xs text-[var(--ink)]"
      style={{ left: `${at * 100}%`, transform: `translateX(${shift})` }}
    >
      {children}
    </div>
  );
}

/**
 * Day rows as bars. Past about two months a bar per day is a smear, so days
 * group into weeks and each bar is that week's daily average. The unit stays
 * "per day" either way, which keeps ranges comparable.
 *
 * Weeks count back from the last day, so only the first can be short.
 */
export function toBars(rows, key, today) {
  const cell = (days) => ({
    from: days[0].day,
    to: days[days.length - 1].day,
    value: days.reduce((sum, d) => sum + (Number(d[key]) || 0), 0) / days.length,
    unfinished: days[days.length - 1].day === today,
  });
  if (rows.length <= 62) return rows.map((r) => cell([r]));
  const bars = [];
  for (let end = rows.length; end > 0; end -= 7) bars.unshift(cell(rows.slice(Math.max(0, end - 7), end)));
  return bars;
}

export const barLabel = (bar) =>
  bar.from === bar.to
    ? dayLabel(parseDay(bar.from))
    : `${dayLabel(parseDay(bar.from))} to ${dayLabel(parseDay(bar.to))}`;
export const barValue = (bar) => (bar.from === bar.to ? num(bar.value) : dec(bar.value, 1));

/** Daily bars with a readout. The bar still filling is striped. */
export function DayBars({ rows, valueKey, today, unit, height = 180, color = "var(--ink)", stripe }) {
  const bars = useMemo(() => toBars(rows, valueKey, today), [rows, valueKey, today]);
  const [active, setActive, keys] = useActive(bars.length);
  const max = niceMax(Math.max(...bars.map((b) => b.value), 0));
  const labels = new Set(spread(bars.length, bars.length <= 7 ? 7 : 5));
  const hovered = active == null ? null : bars[active];

  return (
    <div
      {...keys}
      role="group"
      aria-label={`${unit} per day. Use the arrow keys to read each bar.`}
      onPointerLeave={() => setActive(null)}
      className="rounded-xl pt-9"
    >
      <div className="relative ml-9" style={{ height }}>
        {[0, 0.5, 1].map((t) => (
          <div key={t} className="absolute inset-x-0 border-t border-[var(--rule)]" style={{ bottom: `${t * 100}%` }}>
            <span className="absolute -left-9 -translate-y-1/2 text-[11px] tabular-nums text-[var(--soft)]">
              {compact(max * t)}
            </span>
          </div>
        ))}
        <div className="absolute inset-0 flex">
          {bars.map((bar, i) => (
            <div
              key={bar.from}
              onPointerEnter={() => setActive(i)}
              className="flex h-full min-w-0 flex-1 items-end justify-center"
            >
              <div
                className={`adm-rise w-[82%] max-w-11 rounded-t-[10px] ${bar.unfinished ? "adm-stripes border border-b-0" : ""}`}
                style={{
                  height: `${(bar.value / max) * 100}%`,
                  minHeight: bar.value > 0 ? 3 : 0,
                  opacity: active == null || active === i ? 1 : 0.4,
                  animationDelay: `${Math.min(i * 12, 300)}ms`,
                  ...(bar.unfinished
                    ? { borderColor: color, "--stripe": stripe ?? color }
                    : { background: color }),
                }}
              />
            </div>
          ))}
        </div>
        {hovered && (
          <div className="absolute inset-x-0 -top-9">
            <Tip at={(active + 0.5) / bars.length}>
              <strong className="font-semibold">{barValue(hovered)}</strong>{" "}
              <span className="text-[var(--muted)]">
                {hovered.from === hovered.to ? unit : `${unit} a day`}, {barLabel(hovered)}
                {hovered.unfinished ? ", so far" : ""}
              </span>
            </Tip>
          </div>
        )}
      </div>
      <div className="ml-9 mt-2 flex h-4 text-[11px] text-[var(--soft)]">
        {bars.map((bar, i) => (
          <div key={bar.from} className="relative min-w-0 flex-1">
            {labels.has(i) && (
              <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">
                {dayLabel(parseDay(bar.from))}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/** The table twin for DayBars, newest first. */
export const dayTable = (rows, valueKey, today, label) => ({
  columns: ["Day", label],
  rows: toBars(rows, valueKey, today)
    .map((b) => [barLabel(b) + (b.unfinished ? " (so far)" : ""), barValue(b)])
    .reverse(),
});

const straight = (points) => points.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join("");

/** Monotone cubic path, so a curve never swings past the points it joins. */
function smooth(points) {
  if (points.length < 3) return straight(points);
  const slope = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]));
  const tangent = points.map((_, i) => {
    if (i === 0) return slope[0];
    if (i === points.length - 1) return slope[i - 1];
    const [a, b] = [slope[i - 1], slope[i]];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return points.slice(1).reduce((path, [x, y], i) => {
    const [px, py] = points[i];
    const third = (x - px) / 3;
    return `${path}C${px + third},${py + tangent[i] * third} ${x - third},${y - tangent[i + 1] * third} ${x},${y}`;
  }, `M${points[0]}`);
}

function useWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

const LINE_STYLES = [
  { stroke: "var(--ink)" },
  { stroke: "var(--violet)", strokeDasharray: "2 6" },
];

/**
 * One or two lines over the same axis. `points` is [{ x, label, ...values }]
 * with x numeric. The second line is dotted as well as violet, so the pair
 * reads without color.
 *
 * A point marked `unfinished` is today: its last stretch is drawn faint, so a
 * half-counted day doesn't look like a crash. `sampled` is for values measured
 * only on certain days. It dots each one and joins them with straight lines,
 * because a curve would invent the days between.
 */
export function Lines({ points, series, height = 200, yFormat = compact, xTicks, sampled = false, ariaLabel }) {
  const [ref, width] = useWidth();
  const [active, setActive, keys] = useActive(points.length);
  const left = 40;
  const top = 44;
  const right = 8;
  const max = niceMax(Math.max(...points.flatMap((p) => series.map((s) => Number(p[s.key]) || 0)), 0));
  const [x0, x1] = [points[0]?.x ?? 0, points[points.length - 1]?.x ?? 1];
  const x = (v) => left + ((v - x0) / (x1 - x0 || 1)) * Math.max(0, width - left - right);
  const y = (v) => top + (1 - v / max) * (height - top);
  const ticks = xTicks ?? spread(points.length, 4);
  const at = active == null ? null : points[active];

  const nearest = (e) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
    let best = 0;
    points.forEach((p, i) => {
      if (Math.abs(x(p.x) - px) < Math.abs(x(points[best].x) - px)) best = i;
    });
    setActive(best);
  };

  return (
    <div>
      <div
        ref={ref}
        {...keys}
        role="group"
        aria-label={`${ariaLabel}. Use the arrow keys to read each point.`}
        onPointerMove={nearest}
        onPointerLeave={() => setActive(null)}
        className="relative rounded-xl"
      >
        <svg width="100%" height={height + 24} aria-hidden="true" className="block overflow-visible">
          {width > 0 && (
            <>
              {[0, 0.5, 1].map((t) => (
                <g key={t}>
                  <line x1={left} x2={width - right} y1={y(max * t)} y2={y(max * t)} stroke="var(--rule)" />
                  <text x="0" y={y(max * t) + 4} fontSize="11" fill="var(--soft)">
                    {yFormat(max * t)}
                  </text>
                </g>
              ))}
              {ticks.map((i) => (
                <text
                  key={i}
                  x={x(points[i].x)}
                  y={height + 20}
                  fontSize="11"
                  fill="var(--soft)"
                  textAnchor={i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"}
                >
                  {points[i].label}
                </text>
              ))}
              {at && <line x1={x(at.x)} x2={x(at.x)} y1={top} y2={height} stroke="var(--soft)" />}
              {series.map((s, si) => {
                const known = points.filter((p) => p[s.key] != null);
                if (!known.length) return null;
                const done = known.filter((p) => !p.unfinished);
                const mark = at?.[s.key] != null ? at : (done[done.length - 1] ?? known[0]);
                const xy = (p) => [x(p.x), y(Number(p[s.key]))];
                const today = known.length > done.length ? known[known.length - 1] : null;
                const line = {
                  fill: "none",
                  strokeWidth: 2.5,
                  strokeLinecap: "round",
                  strokeLinejoin: "round",
                  ...LINE_STYLES[si],
                };
                return (
                  <g key={s.key}>
                    {done.length > 0 && <path d={(sampled ? straight : smooth)(done.map(xy))} {...line} />}
                    {today && done.length > 0 && (
                      <path d={straight([xy(done[done.length - 1]), xy(today)])} {...line} opacity="0.25" />
                    )}
                    {sampled &&
                      done.map((p) => (
                        <circle key={p.x} cx={xy(p)[0]} cy={xy(p)[1]} r="4" fill={LINE_STYLES[si].stroke} stroke="white" strokeWidth="2" />
                      ))}
                    <circle
                      cx={x(mark.x)}
                      cy={y(Number(mark[s.key]))}
                      r="5"
                      fill={LINE_STYLES[si].stroke}
                      stroke="white"
                      strokeWidth="2"
                    />
                  </g>
                );
              })}
            </>
          )}
        </svg>
        {at && width > 0 && (
          <Tip at={x(at.x) / width}>
            <span className="text-[var(--muted)]">
              {at.label}
              {at.unfinished ? ", so far" : ""}
            </span>
            {series.map((s) => (
              <span key={s.key}>
                {"  "}
                <strong className="ml-1 font-semibold">{yFormat(at[s.key])}</strong>{" "}
                <span className="text-[var(--muted)]">{s.label.toLowerCase()}</span>
              </span>
            ))}
          </Tip>
        )}
      </div>
      {series.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-5">
          {series.map((s, i) => (
            <span key={s.key} className="flex items-center gap-2 text-xs text-[var(--soft)]">
              <svg width="20" height="6" aria-hidden="true">
                <line x1="2" y1="3" x2="18" y2="3" strokeWidth="2.5" strokeLinecap="round" {...LINE_STYLES[i]} />
              </svg>
              {s.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/** Day rows as Lines points. */
export const dayPoints = (rows, today) =>
  rows.map((r, i) => ({ ...r, x: i, label: dayLabel(parseDay(r.day)), unfinished: r.day === today }));

/** A tiny shape of a series, for a button that already prints its number. */
export function Spark({ values, className = "" }) {
  const max = Math.max(...values, 1);
  const points = values.map((v, i) => [(i / Math.max(1, values.length - 1)) * 100, 23 - (v / max) * 20]);
  return (
    <svg viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true" className={`h-6 w-full ${className}`}>
      <path d={smooth(points)} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Nested circles sized by area: the people who came this month hold the people
 * who came this week, who hold the people who come on a day.
 */
export function Reach({ month, week, day }) {
  const max = Math.max(month, week, day, 1);
  const size = 220;
  const rings = [
    { key: "month", value: month, label: "this month", fill: "rgba(22,22,22,.1)" },
    { key: "week", value: week, label: "this week", fill: "rgba(22,22,22,.22)" },
    { key: "day", value: day, label: "a day", fill: "var(--ink)" },
  ].map((r) => ({ ...r, r: Math.sqrt((r.value || 0) / max) * (size / 2) }));

  // Labels sit level with the top of each circle, pushed down if two are close.
  let last = -Infinity;
  const placed = rings.map((ring) => {
    const top = size - ring.r * 2 + 4;
    const labelY = Math.max(top + 12, last + 50);
    last = labelY;
    return { ...ring, top, labelY };
  });

  return (
    <svg
      viewBox={`0 0 350 ${size + 8}`}
      className="w-full max-w-[380px]"
      role="img"
      aria-label={`${num(month)} people this month, ${num(week)} this week, ${avg(day)} on an average day`}
    >
      {placed.map((ring) => (
        <circle key={ring.key} cx={size / 2} cy={size + 4 - ring.r} r={ring.r} fill={ring.fill} />
      ))}
      {placed.map((ring) => (
        <g key={ring.key}>
          <path
            d={`M${size / 2},${ring.top}L${size + 6},${ring.labelY - 5}H${size + 24}`}
            fill="none"
            stroke="var(--ink)"
          />
          <circle cx={size / 2} cy={ring.top} r="3" fill="var(--ink)" />
          <text x={size + 32} y={ring.labelY + 3} fontSize="24" fontWeight="500" letterSpacing="-0.8" fill="var(--ink)">
            {ring.key === "day" ? avg(ring.value) : num(ring.value)}
          </text>
          <text x={size + 32} y={ring.labelY + 20} fontSize="12" fill="var(--soft)">
            {ring.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** A half dial of ticks for one share. The number in the middle is exact. */
export function Dial({ value, caption, color = "var(--lav)", track = "#3a3a3e" }) {
  const count = 25;
  const lit = Math.round((Number(value) || 0) * count);
  return (
    <svg viewBox="0 0 300 168" className="mx-auto w-full max-w-[340px]" role="img" aria-label={`${pct(value, 0)}, ${caption}`}>
      {Array.from({ length: count }, (_, i) => {
        const angle = Math.PI * (1 - i / (count - 1));
        const [c, s] = [Math.cos(angle), Math.sin(angle)];
        return (
          <line
            key={i}
            x1={150 + c * 100}
            y1={150 - s * 100}
            x2={150 + c * 138}
            y2={150 - s * 138}
            stroke={i < lit ? color : track}
            strokeWidth="9"
            strokeLinecap="round"
          />
        );
      })}
      <text x="150" y="132" textAnchor="middle" fontSize="52" fontWeight="500" letterSpacing="-2" fill="currentColor">
        {value == null ? "n/a" : pct(value, 0)}
      </text>
      <text x="150" y="156" textAnchor="middle" fontSize="13" fill="var(--soft)">
        {caption}
      </text>
    </svg>
  );
}

/**
 * Shares as tall columns. The solid part did it, the striped part hasn't.
 * The lowest column is picked out, since that is the one to work on.
 */
export function ShareColumns({ items, height = 210 }) {
  const known = items.filter((i) => i.value != null);
  const lowest = known.length ? known.reduce((a, b) => (b.value < a.value ? b : a)) : null;
  return (
    <ol className="flex gap-2">
      {items.map((item, i) => {
        const low = lowest && lowest.value < 1 && item.key === lowest.key;
        return (
          <li key={item.key} className="min-w-0 flex-1" title={item.title}>
            <p className="mb-1.5 text-sm font-medium sm:text-lg sm:tracking-[-0.03em]">
              {item.value == null ? "\u00a0" : pct(item.value, 0)}
            </p>
            <div
              className="adm-stripes relative overflow-hidden rounded-2xl"
              style={{ height, "--stripe": "rgba(22,22,22,.16)" }}
            >
              <div
                className="adm-rise absolute inset-x-0 bottom-0 rounded-2xl"
                style={{
                  height: `${(item.value ?? 0) * 100}%`,
                  background: low ? "var(--lav)" : "var(--mint)",
                  animationDelay: `${i * 50}ms`,
                }}
              />
            </div>
            <p className="mt-2 hidden text-xs leading-snug text-[var(--soft)] sm:block">{item.label}</p>
            <p className="mt-2 text-[10px] leading-tight text-[var(--soft)] sm:hidden">{item.short ?? item.label}</p>
          </li>
        );
      })}
    </ol>
  );
}

/** Counts across ordered buckets, each printed on its bar. */
export function Histogram({ rows, format = num, height = 150, color = "var(--ink)", unit }) {
  const max = Math.max(...rows.map((r) => r.count), 0) || 1;
  return (
    <div>
      {unit && <p className="mb-2 text-xs text-[var(--soft)]">{unit}</p>}
      <ol className="flex items-end gap-1.5">
        {rows.map((row, i) => (
          <li key={row.bucket} className="min-w-0 flex-1 text-center">
            <div className="flex flex-col justify-end" style={{ height }}>
              <span className="mb-1 text-xs font-medium">{format(row.count)}</span>
              <div
                className="adm-rise shrink-0 rounded-t-xl"
                style={{
                  height: Math.max(row.count > 0 ? 3 : 0, (row.count / max) * (height - 22)),
                  background: color,
                  animationDelay: `${i * 40}ms`,
                }}
              />
            </div>
            <span className="mt-1.5 block whitespace-nowrap border-t border-[var(--rule)] pt-1.5 text-[11px] text-[var(--soft)]">
              {row.bucket}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Fewest finished nudges an hour needs before it can be called the best. */
const MIN_HOUR_SAMPLE = 10;

export function bestHour(hours) {
  const solid = hours.filter((h) => h.rate != null && h.resolved >= MIN_HOUR_SAMPLE);
  return solid.length ? solid.reduce((a, b) => (b.rate > a.rate ? b : a)) : null;
}

/**
 * A 24-hour clock face, midnight at the top. A longer spoke means more of the
 * nudges sent that hour got answered.
 */
export function NudgeClock({ hours }) {
  const id = useId();
  const [active, setActive, keys] = useActive(24);
  const byHour = new Map(hours.map((h) => [h.hour, h]));
  const best = bestHour(hours);
  const top = Math.max(...hours.map((h) => h.rate ?? 0), 0.01);
  const shown = active == null ? best : (byHour.get(active) ?? { hour: active, rate: null });
  const point = (hour, r) => {
    const a = (hour / 24) * Math.PI * 2 - Math.PI / 2;
    return [150 + Math.cos(a) * r, 150 + Math.sin(a) * r];
  };

  return (
    <div {...keys} role="group" aria-labelledby={id} className="rounded-3xl">
      <svg viewBox="-14 0 328 300" className="mx-auto w-full max-w-[320px]" onPointerLeave={() => setActive(null)}>
        <title id={id}>Answer rate by the hour a nudge was sent. Use the arrow keys to read each hour.</title>
        {Array.from({ length: 24 }, (_, hour) => {
          const row = byHour.get(hour);
          const [x1, y1] = point(hour, 62);
          const [ex, ey] = point(hour, 124);
          const [x2, y2] = point(hour, 62 + ((row?.rate ?? 0) / top) * 62);
          const on = shown?.hour === hour;
          return (
            <g key={hour} onPointerEnter={() => setActive(hour)}>
              <line x1={x1} y1={y1} x2={ex} y2={ey} stroke="var(--page)" strokeWidth="11" strokeLinecap="round" />
              {row?.rate > 0 && (
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={on ? "var(--violet)" : "var(--ink)"}
                  strokeWidth="11"
                  strokeLinecap="round"
                />
              )}
              <line x1={x1} y1={y1} x2={ex} y2={ey} stroke="transparent" strokeWidth="24" />
            </g>
          );
        })}
        {[0, 6, 12, 18].map((hour) => {
          const [x, y] = point(hour, 143);
          return (
            <text key={hour} x={x} y={y + 4} textAnchor="middle" fontSize="11" fill="var(--soft)">
              {hourLabel(hour).replace(" ", "")}
            </text>
          );
        })}
        {!shown && (
          <text x="150" y="147" textAnchor="middle" fontSize="12" fill="var(--soft)">
            <tspan x="150">too few to</tspan>
            <tspan x="150" dy="16">pick a best hour</tspan>
          </text>
        )}
        {shown && (
          <g textAnchor="middle" role="status">
            <text x="150" y="133" fontSize="12" fill="var(--soft)">
              {active == null ? "best at" : "sent at"}
            </text>
            <text x="150" y="158" fontSize="24" fontWeight="500" letterSpacing="-0.8" fill="var(--ink)">
              {hourLabel(shown.hour)}
            </text>
            <text x="150" y="176" fontSize="12" fill="var(--soft)">
              {shown.rate == null ? "no nudges" : `${pct(shown.rate, 0)} of ${num(shown.resolved)}`}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

const PART_FILLS = ["var(--ink)", "var(--violet)", "var(--lav)", "var(--mint)"];

/** One whole split into up to four parts, with the amounts listed under it. */
export function Split({ parts, empty }) {
  const total = parts.reduce((sum, p) => sum + p.value, 0);
  if (!total) return <p className="py-6 text-sm text-[var(--soft)]">{empty}</p>;
  return (
    <div>
      <div className="flex h-7 gap-0.5" aria-hidden="true">
        {parts.map((p, i) =>
          p.value > 0 ? (
            <div
              key={p.label}
              title={`${p.label}: ${num(p.value)}`}
              className="rounded-md first:rounded-l-xl last:rounded-r-xl"
              style={{ flexGrow: p.value, flexBasis: 0, minWidth: 4, background: PART_FILLS[i] }}
            />
          ) : null,
        )}
      </div>
      <ul className="mt-4">
        {parts.map((p, i) => (
          <li key={p.label} className="flex items-center gap-2.5 border-t border-[var(--rule)] py-2 text-sm first:border-t-0">
            <span className="size-2.5 rounded-full" style={{ background: PART_FILLS[i] }} />
            <span className="flex-1 text-[var(--soft)]">{p.label}</span>
            <span className="tabular-nums text-[var(--soft)]">{num(p.value)}</span>
            <span className="w-11 text-right font-medium tabular-nums">{pct(p.value / total, 0)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Light to dark violet, by eye-even steps in OKLCH. */
const heat = (rate) => `oklch(${0.96 - rate * 0.5} ${0.02 + rate * 0.2} 288)`;

/**
 * Rates by row and column: retention by day, by friend count, by cohort week.
 * The number is always printed. A striped cell means nobody has got there yet,
 * which is different from 0%.
 *
 * rows: [{ key, label, size?, cells: { [column]: { rate, eligible, retained } } }]
 */
export function HeatTable({ columns, rows, empty = "Nobody started in this range." }) {
  if (!rows.length) return <p className="py-6 text-sm text-[var(--soft)]">{empty}</p>;
  const sized = rows.some((r) => r.size != null);
  return (
    <div className="relative overflow-x-auto" tabIndex={0} role="group" aria-label="Retention table">
      <table className="w-full border-separate border-spacing-[3px] text-xs tabular-nums">
        <thead>
          <tr className="text-[var(--soft)]">
            <th scope="col">
              <span className="sr-only">Group</span>
            </th>
            {sized && (
              <th scope="col" className="px-2 text-right font-normal">
                People
              </th>
            )}
            {columns.map((c) => (
              <th key={c.key} scope="col" className="pb-1 font-normal">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key}>
              <th scope="row" className="whitespace-nowrap pr-3 text-left font-normal">
                {row.label}
              </th>
              {sized && <td className="px-2 text-right text-[var(--soft)]">{row.size == null ? "" : num(row.size)}</td>}
              {columns.map((c) => {
                const cell = row.cells[c.key];
                if (cell?.rate == null) {
                  return (
                    <td
                      key={c.key}
                      title="Nobody here has reached this point yet."
                      className="adm-stripes h-9 min-w-9 rounded-lg"
                      style={{ "--stripe": "rgba(22,22,22,.1)" }}
                    >
                      <span className="sr-only">not yet</span>
                    </td>
                  );
                }
                const rate = Math.min(1, Number(cell.rate));
                return (
                  <td
                    key={c.key}
                    title={`${num(cell.retained)} of ${num(cell.eligible)}`}
                    className="h-9 min-w-9 rounded-lg px-1 text-center font-medium"
                    style={{ background: heat(rate), color: rate > 0.45 ? "#fff" : "var(--ink)" }}
                  >
                    {pct(rate, 0)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
