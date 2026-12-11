"use client";

import { num, pct } from "./format";

/**
 * Rows of rates against a few columns: retention by day, by friend count, by
 * cohort week. A table rather than lines because several rows have gaps, like
 * a cohort too young for day 30, and a gap in a table reads as "not yet" where a
 * line would just stop or, worse, drop to zero.
 *
 * Each cell is shaded on one ink, light to dark, by its rate. The number is
 * always printed, so the shade is never the only encoding. A cell with an empty
 * denominator shows a dot and says why on hover.
 *
 * rows: [{ key, label, size?, cells: { [columnKey]: { rate, eligible, retained } } }]
 */
export default function RateTable({ columns, rows, sizeLabel = "People", empty, compact = false }) {
  if (!rows.length) {
    return <p className="py-8 text-sm text-gray-400">{empty ?? "Nobody in this cohort yet."}</p>;
  }
  const cellPad = compact ? "px-1 py-1" : "px-2 py-1.5";

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-separate border-spacing-[2px] text-xs tabular-nums">
        <thead>
          <tr className="text-[10px] font-semibold uppercase tracking-[0.1em] text-gray-400">
            <th className="py-1 pr-3 text-left font-semibold" scope="col" />
            {rows.some((r) => r.size != null) && (
              <th className="px-2 py-1 text-right font-semibold" scope="col">
                {sizeLabel}
              </th>
            )}
            {columns.map((c) => (
              <th key={c.key} className={`${cellPad} text-center font-semibold`} scope="col">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key}>
              <th scope="row" className="whitespace-nowrap py-1 pr-3 text-left font-normal text-gray-600">
                {row.label}
              </th>
              {rows.some((r) => r.size != null) && (
                <td className="px-2 py-1 text-right text-gray-500">{num(row.size)}</td>
              )}
              {columns.map((c) => {
                const cell = row.cells[c.key];
                const rate = cell?.rate;
                if (rate == null) {
                  return (
                    <td
                      key={c.key}
                      title="No data: nobody here has reached this day yet."
                      className={`${cellPad} bg-gray-50 text-center text-gray-300`}
                    >
                      ·
                    </td>
                  );
                }
                const shade = 0.06 + Math.min(1, Number(rate)) * 0.84;
                return (
                  <td
                    key={c.key}
                    title={`${num(cell.retained)} of ${num(cell.eligible)}`}
                    className={`${cellPad} text-center font-semibold`}
                    style={{
                      backgroundColor: `rgba(17,17,17,${shade.toFixed(3)})`,
                      color: shade > 0.45 ? "#ffffff" : "#111111",
                    }}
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
