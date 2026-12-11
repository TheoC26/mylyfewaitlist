"use client";

import { NO_DATA, delta as fmtDelta } from "./format";

/**
 * Layout pieces for the Overview tab.
 *
 * House style: no cards, no shadows, no rounded containers. Structure comes
 * from whitespace and 1px hairlines. The stat grid gets its hairlines from
 * `gap-px` over a gray background: the 1px gap between white cells is the
 * rule, which avoids a border on every cell and the double seams you get from
 * bordering neighbours.
 */

export function Section({ title, note, children, className = "", id }) {
  return (
    <section id={id} className={`border-t border-gray-200 pt-6 ${className}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gray-400">
          {title}
        </h2>
        {note && <p className="text-xs text-gray-400">{note}</p>}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function StatGrid({ children, cols = 4 }) {
  const lg = {
    2: "lg:grid-cols-2",
    3: "lg:grid-cols-3",
    4: "lg:grid-cols-4",
    5: "lg:grid-cols-5",
  }[cols];
  return (
    <div className={`grid grid-cols-2 gap-px bg-gray-200 ${lg}`}>{children}</div>
  );
}

/**
 * One number. `def` is its one-line definition, shown under it and on hover.
 * `delta` is a percent change against `deltaLabel`.
 */
export function Stat({ label, value, def, sub, delta, deltaLabel, big = false }) {
  const empty = value === NO_DATA;
  return (
    <div className="bg-white py-4 pr-4 lg:pl-4 lg:first:pl-0" title={def}>
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-gray-400">
        {label}
      </p>
      <p
        className={`mt-1.5 font-semibold tabular-nums tracking-tight ${
          big ? "text-4xl" : "text-2xl"
        } ${empty ? "text-base font-normal text-gray-300" : "text-black"}`}
      >
        {value}
      </p>
      {delta !== undefined && delta !== null && (
        <p className="mt-1 text-xs tabular-nums text-gray-500">
          {fmtDelta(delta)}{" "}
          <span className="text-gray-400">{deltaLabel ?? "vs previous period"}</span>
        </p>
      )}
      {sub && <p className="mt-1 text-xs text-gray-500">{sub}</p>}
      {def && <p className="mt-1 text-[11px] leading-snug text-gray-400">{def}</p>}
    </div>
  );
}

/** Marks a number that is inferred rather than measured. */
export function Approx() {
  return (
    <span className="ml-1.5 align-middle text-[10px] font-semibold uppercase tracking-wider text-gray-400">
      approx
    </span>
  );
}

export function Skeleton({ className = "" }) {
  return <div className={`animate-pulse bg-gray-50 ${className}`} />;
}

/**
 * What a panel shows when the answer is "not yet". A quiet sentence explains
 * it; an empty pair of axes just looks broken.
 */
export function NotYet({ children }) {
  return <p className="py-8 text-sm text-gray-400">{children}</p>;
}

export function Segmented({ options, value, onChange, ariaLabel }) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="inline-flex divide-x divide-gray-300 overflow-hidden rounded-md border border-gray-300"
    >
      {options.map((option) => {
        const key = option.value ?? option;
        const label = option.label ?? option;
        const active = key === value;
        return (
          <button
            key={key}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(key)}
            className={`px-2.5 py-1 text-xs font-semibold transition-colors ${
              active
                ? "bg-black text-white"
                : "bg-white text-gray-500 hover:text-black"
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

export function PanelTitle({ children }) {
  return (
    <h3 className="text-xs font-semibold uppercase tracking-[0.1em] text-gray-500">
      {children}
    </h3>
  );
}

/** A chart with its title, an optional headline value, and a one-line definition. */
export function ChartPanel({ title, value, def, children }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <PanelTitle>{title}</PanelTitle>
        {value != null && (
          <span className="text-sm font-semibold tabular-nums text-black">{value}</span>
        )}
      </div>
      {def && <p className="mt-0.5 text-[11px] text-gray-400">{def}</p>}
      <div className="mt-2">{children}</div>
    </div>
  );
}

/** A label and value on one baseline, for short lists. */
export function Row({ label, value, def }) {
  return (
    <div className="flex items-baseline justify-between gap-3" title={def}>
      <dt className="text-gray-500">{label}</dt>
      <dd className="shrink-0 font-semibold tabular-nums text-black">{value}</dd>
    </div>
  );
}
