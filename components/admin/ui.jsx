"use client";

import { useId, useState } from "react";
import { NO_DATA, delta as fmtDelta } from "./format";

/**
 * Building blocks for the admin console.
 *
 * Cards are flat and separated by color, with no shadows. Four tones: white for
 * most things, and ink, mint or lavender for the few a page should lead with.
 */

const TONES = {
  white: "bg-white text-[var(--ink)] [--soft:var(--muted)] [--rule:var(--line)]",
  ink: "bg-[var(--ink)] text-white [--soft:#a9a9ae] [--rule:#38383b]",
  mint: "bg-[var(--mint)] text-[var(--ink)] [--soft:#35523a] [--rule:rgba(22,22,22,.18)]",
  lav: "bg-[var(--lav)] text-[var(--ink)] [--soft:#3f3670] [--rule:rgba(22,22,22,.18)]",
};

/**
 * A panel. Pass `table` as { columns, rows } to give a chart a table twin
 * behind a toggle in the corner.
 */
export function Card({ title, def, tone = "white", action, table, className = "", children }) {
  const [asTable, setAsTable] = useState(false);
  return (
    <section className={`flex min-w-0 flex-col rounded-[28px] p-5 sm:p-6 ${TONES[tone]} ${className}`}>
      {(title || action || table) && (
        <header className="mb-4 flex min-h-7 items-start justify-between gap-3">
          <h3 className="flex items-center gap-1.5 text-[15px] font-medium">
            {title}
            {def && <Info text={def} />}
          </h3>
          <div className="flex shrink-0 items-center gap-2">
            {action}
            {table && (
              <button
                type="button"
                aria-pressed={asTable}
                onClick={() => setAsTable((v) => !v)}
                className="rounded-full border border-[var(--rule)] px-2.5 py-1 text-[11px] font-medium text-[var(--soft)]"
              >
                {asTable ? "Chart" : "Table"}
              </button>
            )}
          </div>
        </header>
      )}
      {asTable ? <DataTable {...table} /> : children}
    </section>
  );
}

function DataTable({ columns, rows }) {
  return (
    <div className="max-h-72 overflow-auto" tabIndex={0} role="group" aria-label="Data table">
      <table className="w-full text-xs tabular-nums">
        <thead>
          <tr className="text-[var(--soft)]">
            {columns.map((c, i) => (
              <th key={c} scope="col" className={`py-1.5 font-medium ${i ? "text-right" : "text-left"}`}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]} className="border-t border-[var(--rule)]">
              {r.map((v, i) => (
                <td key={columns[i]} className={`py-1.5 ${i ? "text-right font-medium" : ""}`}>
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A small "i" that explains a number. Fixed to the viewport so no card clips it. */
export function Info({ text }) {
  const [at, setAt] = useState(null);
  const id = useId();
  const open = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const width = 240;
    setAt({
      left: Math.max(12, Math.min(r.left - 12, window.innerWidth - width - 12)),
      top: r.bottom + 8,
      width,
    });
  };
  const close = () => setAt(null);
  return (
    <>
      <button
        type="button"
        aria-label="What this means"
        aria-describedby={at ? id : undefined}
        onPointerEnter={open}
        onPointerLeave={close}
        onFocus={open}
        onBlur={close}
        onClick={open}
        className="inline-grid size-4 shrink-0 place-items-center rounded-full border border-current text-[10px] font-medium leading-none text-[var(--soft)]"
      >
        i
      </button>
      {at && (
        <span
          id={id}
          role="tooltip"
          style={at}
          className="fixed z-50 rounded-2xl border border-[var(--line)] bg-white px-3.5 py-2.5 text-left text-xs font-normal leading-relaxed text-[var(--ink)]"
        >
          {text}
        </span>
      )}
    </>
  );
}

/** Percent change as a pill. Arrow, sign and color all say the same thing. */
export function Delta({ value, title }) {
  if (value == null) return null;
  const flat = Number(Number(value).toFixed(1)) === 0;
  const up = value > 0;
  const color = flat ? "bg-[#e5e5e7]" : up ? "bg-[var(--mint)]" : "bg-[#ffb199]";
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold text-[var(--ink)] ${color}`}
    >
      {!flat && (
        <svg width="7" height="6" viewBox="0 0 7 6" aria-hidden="true">
          <path d={up ? "M3.5 0 7 6H0z" : "M3.5 6 0 0h7z"} fill="currentColor" />
        </svg>
      )}
      {fmtDelta(value)}
    </span>
  );
}

/** The large number a card leads with. */
export function Big({ children, unit, size = "text-5xl" }) {
  const empty = children === NO_DATA;
  return (
    <p className="flex flex-wrap items-baseline gap-x-2">
      <span className={empty ? "text-2xl text-[var(--soft)]" : `${size} font-medium tracking-[-0.04em]`}>
        {children}
      </span>
      {unit && <span className="text-sm text-[var(--soft)]">{unit}</span>}
    </p>
  );
}

/** One number in a row of numbers. */
export function Stat({ label, value, sub, def, delta }) {
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-1.5 text-[13px] text-[var(--soft)]">
        {label}
        {def && <Info text={def} />}
      </p>
      <p className="mt-1 flex flex-wrap items-center gap-2">
        <span
          className={
            value === NO_DATA
              ? "text-lg text-[var(--soft)]"
              : "text-[28px] font-medium leading-tight tracking-[-0.03em]"
          }
        >
          {value}
        </span>
        <Delta value={delta} />
      </p>
      {sub && <p className="mt-0.5 text-xs text-[var(--soft)]">{sub}</p>}
    </div>
  );
}

/** A card holding a row of stats. */
export function Stats({ children, tone, cols = "lg:grid-cols-5", className = "" }) {
  return (
    <Card tone={tone} className={className}>
      <div className={`grid grid-cols-2 gap-x-6 gap-y-6 ${cols}`}>{children}</div>
    </Card>
  );
}

export function Row({ label, value, def }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-t border-[var(--rule)] py-2.5 text-sm first:border-t-0">
      <dt className="flex items-center gap-1.5 text-[var(--soft)]">
        {label}
        {def && <Info text={def} />}
      </dt>
      <dd className="shrink-0 font-medium tabular-nums">{value}</dd>
    </div>
  );
}

export function Segmented({ options, value, onChange, ariaLabel }) {
  return (
    <div role="group" aria-label={ariaLabel} className="inline-flex rounded-full bg-white p-1">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
              active ? "bg-[var(--ink)] text-white" : "text-[var(--muted)] hover:text-[var(--ink)]"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function NotYet({ children }) {
  return <p className="py-6 text-sm text-[var(--soft,var(--muted))]">{children}</p>;
}

export function ViewTitle({ children, sub }) {
  return (
    <div className="mb-6">
      <h1 className="max-w-4xl text-balance text-[28px] font-medium leading-[1.15] tracking-[-0.035em] sm:text-[38px]">
        {children}
      </h1>
      {sub && <p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">{sub}</p>}
    </div>
  );
}

/**
 * Holds a section's place until its payload lands. On a refetch the old numbers
 * stay up, dimmed, so nothing jumps.
 */
export function Loaded({ entries, height = "h-64", children }) {
  const missing = entries.filter((e) => !e?.payload?.data);
  if (!missing.length) {
    const stale = entries.find((e) => e.error);
    return (
      <div className={`adm-in ${entries.some((e) => e.loading) ? "opacity-60" : ""}`}>
        {stale && (
          <p className="mb-3 text-xs text-[#b42318]">Refresh failed, showing older numbers: {stale.error}</p>
        )}
        {children(...entries.map((e) => e.payload.data))}
      </div>
    );
  }
  const failed = missing.find((e) => e?.error && !e.loading);
  if (failed) {
    return (
      <Card>
        <p className="text-sm text-[#b42318]">Could not load this part: {failed.error}</p>
      </Card>
    );
  }
  return <div role="status" aria-label="Loading" className={`animate-pulse rounded-[28px] bg-white/70 ${height}`} />;
}
