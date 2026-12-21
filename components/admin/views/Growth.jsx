"use client";

import { useState } from "react";
import { Card, Loaded, NotYet, Segmented, Stat, Stats, ViewTitle } from "../ui";
import { DayBars, HeatTable, Lines, ShareColumns, dayTable } from "../charts";
import { change, dayLabel, dec, num, parseDay, pct, pctTick } from "../format";
import { stepItems } from "./Overview";

const POSTHOG_URL = process.env.NEXT_PUBLIC_POSTHOG_DASHBOARD_URL;
const dayColumns = (days) => days.map((n) => ({ key: n, label: `Day ${n}` }));
const byDay = (points) => Object.fromEntries((points ?? []).map((p) => [p.day, p]));

function Onboarding({ d }) {
  const [window, setWindow] = useState("24h");
  if (d.range.population === "legacy") {
    return (
      <Card title="Onboarding">
        <NotYet>
          Legacy accounts signed up before 2.2.0, so they have no 2.2.0 onboarding. Switch to
          Everyone or New.
        </NotYet>
      </Card>
    );
  }
  const items = stepItems(d.steps, window);
  return (
    <Card
      title="What new people get done"
      def="Share of new accounts that did each step in time. Counts only people who have had that long. Lavender marks the lowest."
      action={
        <div className="rounded-full bg-[var(--page)]">
          <Segmented
            options={[
              { value: "24h", label: "First day" },
              { value: "7d", label: "First week" },
            ]}
            value={window}
            onChange={setWindow}
            ariaLabel="Time since signup"
          />
        </div>
      }
    >
      {items.some((i) => i.value != null) ? (
        <ShareColumns items={items} />
      ) : (
        <NotYet>Nobody in this range has had that long yet.</NotYet>
      )}
      <p className="mt-5 text-xs text-[var(--muted)]">
        Posted again on day 1 means a clip on the signup day and on the next local day. For where
        people stop screen by screen, see{" "}
        {POSTHOG_URL ? (
          <a href={POSTHOG_URL} target="_blank" rel="noreferrer" className="font-medium text-[var(--ink)] underline underline-offset-2">
            PostHog
          </a>
        ) : (
          "PostHog"
        )}
        .
      </p>
    </Card>
  );
}

function Cohorts({ d }) {
  const [mode, setMode] = useState("opened");
  const weekly = (mode === "opened" ? d.weekly : d.posting_weekly) ?? [];
  return (
    <Card
      title="Week by week"
      def="Rows are the Monday people started. Column N is the share back in days 7N to 7N+6. Week 0 includes their first day. A cell fills in once the whole week has passed."
      action={
        <div className="rounded-full bg-[var(--page)]">
          <Segmented
            options={[
              { value: "opened", label: "Opened" },
              { value: "posted", label: "Posted" },
            ]}
            value={mode}
            onChange={setMode}
            ariaLabel="Weekly measure"
          />
        </div>
      }
    >
      <HeatTable
        columns={Array.from({ length: 12 }, (_, k) => ({ key: k, label: `W${k}` }))}
        rows={weekly.map((w) => ({
          key: w.week,
          label: dayLabel(parseDay(w.week)),
          size: w.size,
          cells: Object.fromEntries(
            (w.cells ?? []).map((c) => [c.k, { rate: c.rate, eligible: c.eligible, retained: c.active }]),
          ),
        }))}
      />
    </Card>
  );
}

export default function Growth({ sections }) {
  return (
    <div className="space-y-4">
      <ViewTitle sub="New people, what they do first, and whether they stay.">Growth</ViewTitle>

      <Loaded entries={[sections.pulse, sections.onboarding]} height="h-32">
        {(p, o) => (
          <Stats tone="mint">
            <Stat label="New people" value={num(p.current.new_users)} delta={change(p.current.new_users, p.previous?.new_users)} def="Accounts made on 2.2.0 or later." />
            <Stat label="Legacy returns" value={num(p.current.legacy_returns)} delta={change(p.current.legacy_returns, p.previous?.legacy_returns)} def="Older accounts that opened 2.2.0 for the first time." />
            <Stat label="Signed up" value={num(o.cohort_size)} def="New accounts the onboarding steps below are measured on." />
            <Stat
              label="Time to first clip"
              value={o.median_hours_to_first_clip == null ? "no data" : `${dec(o.median_hours_to_first_clip, 1)} h`}
              def="Median hours from signup to the first upload, among people who have posted."
            />
            <Stat label="Ever posted" value={pct(o.cohort_size > 0 ? o.posted_ever / o.cohort_size : null, 0)} def="Share of new accounts with at least one clip." />
          </Stats>
        )}
      </Loaded>

      <Loaded entries={[sections.onboarding]} height="h-80">
        {(d) => <Onboarding d={d} />}
      </Loaded>

      <Loaded entries={[sections.pulse]} height="h-72">
        {(d) => (
          <div className="grid gap-4 lg:grid-cols-2">
            <Card
              title="New people a day"
              def="Accounts made on 2.2.0 or later."
              table={dayTable(d.series, "new_users", d.range.today, "New")}
            >
              <DayBars rows={d.series} valueKey="new_users" today={d.range.today} unit="new people" height={150} />
            </Card>
            <Card
              title="Legacy returns a day"
              def="Older accounts opening 2.2.0 for the first time."
              table={dayTable(d.series, "legacy_returns", d.range.today, "Legacy")}
            >
              <DayBars rows={d.series} valueKey="legacy_returns" today={d.range.today} unit="returned" height={150} color="var(--violet)" />
            </Card>
          </div>
        )}
      </Loaded>

      <Loaded entries={[sections.retention]} height="h-96">
        {(d) => (
          <div className="space-y-4">
            <div className="grid gap-4 xl:grid-cols-2">
              <Card
                title="Do friends make people stay?"
                def="Retention by how many friends someone had at the end of day 1. The invite gate asks for 4. If the 4-6 and 7+ rows sit well above the others, the gate is working."
              >
                <HeatTable
                  columns={dayColumns([1, 7, 14, 30])}
                  rows={(d.by_friends ?? []).map((b) => ({
                    key: b.bucket,
                    label: `${b.bucket} friends`,
                    size: b.size,
                    cells: byDay(b.points),
                  }))}
                />
              </Card>
              <Card
                title="Coming back and posting again"
                def="Opened: active on exactly that day. Posted: of people who posted a shared clip on day 0, the share who posted one on that day. Legacy accounts count from the day they updated."
              >
                <HeatTable
                  columns={dayColumns([1, 3, 7, 14, 30])}
                  rows={[
                    { key: "opened", label: "Opened", cells: byDay(d.curve) },
                    { key: "posted", label: "Posted", cells: byDay(d.posting_curve) },
                    ...(d.by_era ?? []).map((g) => ({
                      key: g.group,
                      label: g.group === "new" ? "New, opened" : "Legacy, opened",
                      size: g.size,
                      cells: byDay(g.points),
                    })),
                  ]}
                />
                <p className="mt-4 text-xs text-[var(--muted)]">{num(d.cohort_size)} people started in this range.</p>
              </Card>
            </div>
            <Card title="Retention curve" def="Share active on exactly each day after they started.">
              {(d.curve ?? []).filter((p) => p.rate != null).length > 1 ? (
                <Lines
                  points={d.curve.filter((p) => p.rate != null).map((p) => ({ ...p, x: p.day, label: `Day ${p.day}` }))}
                  series={[{ key: "rate", label: "Opened" }]}
                  sampled
                  yFormat={pctTick}
                  ariaLabel="Share of people active on each day after they started"
                />
              ) : (
                <NotYet>Not enough history for a curve yet.</NotYet>
              )}
            </Card>
            <Cohorts d={d} />
          </div>
        )}
      </Loaded>
    </div>
  );
}
