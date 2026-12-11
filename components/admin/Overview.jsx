"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import Funnel from "./Funnel";
import RankedBars from "./RankedBars";
import RateTable from "./RateTable";
import {
  Approx,
  ChartPanel,
  NotYet,
  PanelTitle,
  Row,
  Section,
  Segmented,
  Skeleton,
  Stat,
  StatGrid,
} from "./primitives";
import { change, dec, num, parseDay, pct, pctTick, relativeTime } from "./format";

/**
 * The product dashboard for the 2.2.0 era.
 *
 * Nine sections, each one request to /api/admin/analytics and one SQL function
 * behind it. They load in parallel and each draws when it lands, so the page
 * paints at once and a slow section holds up nothing else.
 *
 * Charts load through next/dynamic with ssr:false. The <Chart> responsive path
 * measures the DOM, and its initialWidth would otherwise be baked into the
 * server HTML and reflow on hydration.
 */

const TimeSeries = dynamic(() => import("./TimeSeries"), {
  ssr: false,
  loading: () => <Skeleton className="h-[200px] w-full" />,
});
const Bars = dynamic(() => import("./Bars"), {
  ssr: false,
  loading: () => <Skeleton className="h-[200px] w-full" />,
});

const SECTIONS = [
  "pulse",
  "retention",
  "onboarding",
  "streaks",
  "nudges",
  "chats",
  "social",
  "montages",
  "health",
];

const RANGES = [
  { value: 7, label: "7d" },
  { value: 30, label: "30d" },
  { value: 90, label: "90d" },
  { value: 365, label: "1y" },
];
const POPULATIONS = [
  { value: "all", label: "Everyone" },
  { value: "new", label: "New" },
  { value: "legacy", label: "Legacy" },
];
const ZONES = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "UTC",
];
const DEFAULT_PREFS = { days: 30, tz: "America/New_York", population: "all", includeDevs: false };
const PREFS_KEY = "mylyfe_admin_overview_prefs_v2";
const STALE_AFTER_MS = 300_000;
const POSTHOG_URL = process.env.NEXT_PUBLIC_POSTHOG_DASHBOARD_URL;

/** Fires every section's request in parallel and tracks each one on its own. */
function useSections(api, query, reload, onAuthError) {
  const [state, setState] = useState({});
  const authError = useRef(onAuthError);
  authError.current = onAuthError;

  useEffect(() => {
    if (!query) return undefined;
    let live = true;
    setState((prev) =>
      Object.fromEntries(SECTIONS.map((s) => [s, { ...prev[s], loading: true }])),
    );
    for (const section of SECTIONS) {
      const refresh = reload.force ? "&refresh=1" : "";
      api(`?section=${section}&${query}${refresh}`)
        .then((payload) => {
          if (live) setState((p) => ({ ...p, [section]: { payload, error: "", loading: false } }));
        })
        .catch((e) => {
          if (!live) return;
          setState((p) => ({
            ...p,
            [section]: { payload: p[section]?.payload, error: e.message, loading: false },
          }));
          // The parent owns the 401 path: it clears the stored secret.
          if (e.message === "Wrong secret.") authError.current?.();
        });
    }
    return () => {
      live = false;
    };
  }, [api, query, reload]);

  return state;
}

export default function Overview({ api, onAuthError }) {
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  const [hydrated, setHydrated] = useState(false);
  const [reload, setReload] = useState({ n: 0, force: false });
  const [tick, setTick] = useState(Date.now());
  const loadedAt = useRef(0);

  // Prefs live in sessionStorage, which only exists after mount. The first
  // fetch waits for them so a saved range doesn't cost a wasted request.
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(PREFS_KEY) ?? "null");
      if (saved) setPrefs((p) => ({ ...p, ...saved }));
    } catch {
      /* a corrupt pref should not stop the dashboard rendering */
    }
    setHydrated(true);
  }, []);

  const savePrefs = (next) => {
    setPrefs(next);
    setReload((r) => ({ n: r.n, force: false }));
    try {
      sessionStorage.setItem(PREFS_KEY, JSON.stringify(next));
    } catch {
      /* private mode: prefs just won't stick */
    }
  };

  const query = useMemo(
    () =>
      hydrated
        ? new URLSearchParams({
            days: String(prefs.days),
            tz: prefs.tz,
            population: prefs.population,
            includeDevs: prefs.includeDevs ? "1" : "0",
          }).toString()
        : null,
    [hydrated, prefs],
  );

  const sections = useSections(api, query, reload, onAuthError);
  const busy = SECTIONS.some((s) => sections[s]?.loading);

  useEffect(() => {
    if (!busy && hydrated) loadedAt.current = Date.now();
  }, [busy, hydrated]);

  // Keeps "updated 12s ago" honest without refetching.
  useEffect(() => {
    const id = setInterval(() => setTick(Date.now()), 10_000);
    return () => clearInterval(id);
  }, []);

  // Refetch on refocus only once the numbers have gone stale.
  useEffect(() => {
    const onVisible = () => {
      if (
        document.visibilityState === "visible" &&
        loadedAt.current &&
        Date.now() - loadedAt.current > STALE_AFTER_MS
      ) {
        setReload((r) => ({ n: r.n + 1, force: false }));
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  const zones = useMemo(() => {
    let local = null;
    try {
      local = Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
      /* older browsers */
    }
    const list = [...ZONES];
    for (const zone of [local, prefs.tz]) if (zone && !list.includes(zone)) list.push(zone);
    return list;
  }, [prefs.tz]);

  const developers = sections.health?.payload?.data?.population?.developers;
  const fixture = SECTIONS.some((s) => sections[s]?.payload?.fixture);
  const block = (section) => ({ entry: sections[section], tick });

  return (
    <div className="space-y-8">
      <div className="space-y-3 border-b border-gray-200 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Segmented
              options={RANGES}
              value={prefs.days}
              onChange={(days) => savePrefs({ ...prefs, days })}
              ariaLabel="Date range"
            />
            <Segmented
              options={POPULATIONS}
              value={prefs.population}
              onChange={(population) => savePrefs({ ...prefs, population })}
              ariaLabel="Population"
            />
            <label className="flex items-center gap-1.5 text-xs text-gray-500">
              <span className="sr-only">Timezone</span>
              <select
                value={prefs.tz}
                onChange={(e) => savePrefs({ ...prefs, tz: e.target.value })}
                className="rounded-md border border-gray-300 bg-white px-2 py-1 text-xs font-semibold text-gray-600"
              >
                {zones.map((zone) => (
                  <option key={zone} value={zone}>
                    {zone.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-1.5 text-xs text-gray-500">
              <input
                type="checkbox"
                checked={prefs.includeDevs}
                onChange={(e) => savePrefs({ ...prefs, includeDevs: e.target.checked })}
                className="accent-black"
              />
              Include developers{developers != null ? ` (${developers})` : ""}
            </label>
          </div>
          <p className="flex items-center gap-3 text-xs text-gray-400">
            {POSTHOG_URL && (
              <a
                href={POSTHOG_URL}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-gray-600 underline decoration-gray-300 underline-offset-2 hover:text-black"
              >
                PostHog
              </a>
            )}
            <button
              type="button"
              onClick={() => setReload((r) => ({ n: r.n + 1, force: true }))}
              disabled={busy}
              className="font-semibold text-gray-600 underline decoration-gray-300 underline-offset-2 hover:text-black disabled:text-gray-300"
            >
              {busy ? "Loading" : "Refresh"}
            </button>
          </p>
        </div>
        <p className="text-xs text-gray-400">
          Counts people who have opened 2.2.0 or later, each from the day they first did.
          New means the account was made on 2.2.0; legacy means it is older. People who
          turned analytics off are counted. Developers are left out unless ticked.
          {fixture && (
            <span className="ml-1 font-semibold text-gray-600">
              Showing fixture data, not production.
            </span>
          )}
        </p>
      </div>

      <Block title="Pulse" {...block("pulse")}>
        {(d) => <Pulse d={d} />}
      </Block>
      <Block title="Retention" {...block("retention")}>
        {(d) => <Retention d={d} />}
      </Block>
      <Block title="Onboarding" {...block("onboarding")}>
        {(d) => <Onboarding d={d} />}
      </Block>
      <Block title="Streaks" {...block("streaks")}>
        {(d) => <Streaks d={d} />}
      </Block>
      <Block title="Nudges" {...block("nudges")}>
        {(d) => <Nudges d={d} />}
      </Block>
      <Block title="Chats and circles" {...block("chats")}>
        {(d) => <Chats d={d} />}
      </Block>
      <Block title="Friends" {...block("social")}>
        {(d) => <Social d={d} />}
      </Block>
      <Block title="Montages" {...block("montages")}>
        {(d) => <Montages d={d} />}
      </Block>
      <Block title="Health" {...block("health")}>
        {(d) => <Health d={d} />}
      </Block>
    </div>
  );
}

/** One section: a skeleton until its payload lands, then the payload. */
function Block({ title, entry, tick, children }) {
  const payload = entry?.payload;
  const data = payload?.data;
  const range = data?.range;
  const note = range
    ? `${range.from} to ${range.to} · ${range.tz.replace(/_/g, " ")} · updated ${relativeTime(
        payload.generatedAt,
        tick,
      )}${payload.cacheAgeMs > 0 ? " (cached)" : ""} · ${num(payload.computeMs)} ms`
    : null;

  let body;
  if (data) {
    body = (
      <div className={entry.loading ? "opacity-60 transition-opacity" : ""}>{children(data)}</div>
    );
  } else if (entry?.error) {
    body = <p className="text-sm text-red-600">Could not load this section: {entry.error}</p>;
  } else if (payload && !entry.loading) {
    body = <NotYet>No data for this section.</NotYet>;
  } else {
    body = <BlockSkeleton />;
  }

  return (
    <Section title={title} note={note}>
      {body}
      {data && entry.error && (
        <p className="mt-3 text-xs text-red-600">Refresh failed: {entry.error}</p>
      )}
    </Section>
  );
}

function BlockSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-px bg-gray-200 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="bg-white py-4 pr-4 lg:pl-4 lg:first:pl-0">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="mt-2 h-7 w-24" />
          </div>
        ))}
      </div>
      <Skeleton className="h-[180px] w-full" />
    </div>
  );
}

const dayRows = (series) => (series ?? []).map((row) => ({ ...row, date: parseDay(row.day) }));
const vsPrevious = (days) => `vs the ${days} days before`;

// ---------------------------------------------------------------------- pulse

function Pulse({ d }) {
  const cur = d.current ?? {};
  const prev = d.previous ?? {};
  const rows = useMemo(() => dayRows(d.series), [d.series]);
  const label = vsPrevious(d.range.days);
  const stat = (key, title, value, def) => (
    <Stat
      key={key}
      label={title}
      value={value}
      def={def}
      delta={change(cur[key], prev[key])}
      deltaLabel={label}
    />
  );

  return (
    <div className="space-y-8">
      <StatGrid cols={5}>
        {stat("avg_dau", "Daily active", dec(cur.avg_dau, 1), "Average people who opened the app each day.")}
        {stat("wau", "Weekly active", num(cur.wau), "Opened the app in the 7 days ending on the last day.")}
        {stat("mau", "Monthly active", num(cur.mau), "Opened the app in the 28 days ending on the last day.")}
        {stat("stickiness", "Stickiness", pct(cur.stickiness, 1), "Average daily actives over 28 days, divided by monthly actives.")}
        {stat("avg_posters", "Posters a day", dec(cur.avg_posters, 1), "People who posted a clip someone else can see, averaged per day.")}
        {stat("new_users", "New users", num(cur.new_users), "Accounts made on 2.2.0 or later.")}
        {stat("legacy_returns", "Legacy returns", num(cur.legacy_returns), "Older accounts that opened 2.2.0 for the first time.")}
        {stat("clips", "Clips", num(cur.clips), "Clips filmed in the range, any audience. Blocked clips are left out.")}
        {stat("messages", "Messages", num(cur.messages), "Chat messages sent. System lines are left out.")}
        {stat("nudges", "Nudges", num(cur.nudges), "Nudges sent.")}
      </StatGrid>

      <div className="grid gap-8 lg:grid-cols-3">
        <ChartPanel title="Daily active" value={num(cur.dau_last)} def="People who opened the app that day, in their own timezone. The value is the last day, which may still be filling.">
          <TimeSeries rows={rows} series={[{ key: "dau", label: "Daily active" }]} height={200} area ariaLabel="Daily active people" />
        </ChartPanel>
        <ChartPanel title="Era starts" def="People whose 2.2.0 era began that day: new accounts and returning legacy accounts.">
          <TimeSeries
            rows={rows}
            series={[
              { key: "new_users", label: "New" },
              { key: "legacy_returns", label: "Legacy" },
            ]}
            height={200}
            ariaLabel="New and returning legacy people per day"
          />
        </ChartPanel>
        <ChartPanel title="Posters" def="People who posted a clip someone else can see that day.">
          <TimeSeries rows={rows} series={[{ key: "posters", label: "Posters" }]} height={200} ariaLabel="Posters per day" />
        </ChartPanel>
        <ChartPanel title="Clips" def="Clips filmed that day, by when they were filmed.">
          <TimeSeries rows={rows} series={[{ key: "clips", label: "Clips" }]} height={200} ariaLabel="Clips per day" />
        </ChartPanel>
        <ChartPanel title="Messages" def="Chat messages sent that day.">
          <TimeSeries rows={rows} series={[{ key: "messages", label: "Messages" }]} height={200} ariaLabel="Messages per day" />
        </ChartPanel>
        <ChartPanel title="Nudges" def="Nudges sent that day.">
          <TimeSeries rows={rows} series={[{ key: "nudges", label: "Nudges" }]} height={200} ariaLabel="Nudges per day" />
        </ChartPanel>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ retention

const DAY_COLUMNS = (days) => days.map((n) => ({ key: n, label: `D${n}` }));
const cellsByDay = (points) =>
  Object.fromEntries((points ?? []).map((p) => [p.day, p]));

const WEEK_LABEL = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" });

function Retention({ d }) {
  const [mode, setMode] = useState("opened");

  const friendRows = (d.by_friends ?? []).map((b) => ({
    key: b.bucket,
    label: `${b.bucket} friends`,
    size: b.size,
    cells: cellsByDay(b.points),
  }));
  const curveRows = [
    { key: "opened", label: "Opened the app", cells: cellsByDay(d.curve) },
    { key: "posted", label: "Posted again", cells: cellsByDay(d.posting_curve) },
  ];
  const eraRows = (d.by_era ?? []).map((g) => ({
    key: g.group,
    label: g.group === "new" ? "New accounts" : "Legacy accounts",
    size: g.size,
    cells: cellsByDay(g.points),
  }));
  const weekly = mode === "opened" ? d.weekly : d.posting_weekly;
  const weekRows = (weekly ?? []).map((w) => ({
    key: w.week,
    label: `Week of ${WEEK_LABEL.format(parseDay(w.week))}`,
    size: w.size,
    cells: Object.fromEntries(
      (w.cells ?? []).map((c) => [c.k, { rate: c.rate, eligible: c.eligible, retained: c.active }]),
    ),
  }));
  const curvePoints = (d.curve ?? []).filter((p) => p.rate != null);

  return (
    <div className="space-y-10">
      <div>
        <PanelTitle>Retention by friends at the end of day 1</PanelTitle>
        <p className="mt-1 max-w-3xl text-xs text-gray-500">
          The invite gate asks for 4 friends. If the 4-6 and 7+ rows sit well above the 0 and
          1-3 rows, the gate is doing its job. Each cell is the share active on exactly that day
          after day 0, counting only people whose day has ended. Day 0 is the day someone first
          opened 2.2.0.
        </p>
        <div className="mt-4">
          <RateTable
            columns={DAY_COLUMNS([1, 7, 14, 30])}
            rows={friendRows}
            empty="Nobody started in this range."
          />
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          <PanelTitle>Bounded retention</PanelTitle>
          <p className="mt-1 text-xs text-gray-400">
            Opened: active on exactly day N. Posted again: of people who posted a shared clip on
            day 0, the share who posted one on day N. A dot means nobody has reached that day.
          </p>
          <div className="mt-4">
            <RateTable
              columns={DAY_COLUMNS([1, 3, 7, 14, 30])}
              rows={curveRows}
              empty="Nobody started in this range."
            />
          </div>
          <div className="mt-6">
            {curvePoints.length > 1 ? (
              <TimeSeries
                rows={curvePoints}
                xKey="day"
                xType="linear"
                series={[{ key: "rate", label: "Opened on day N" }]}
                height={180}
                yFormat={pctTick}
                xFormat={(v) => `D${v}`}
                xTickValues={curvePoints.map((p) => p.day)}
                ariaLabel="Share of the cohort active on each day after day 0"
              />
            ) : (
              <NotYet>Not enough history for a curve yet.</NotYet>
            )}
          </div>
        </div>
        <div>
          <PanelTitle>New and legacy</PanelTitle>
          <p className="mt-1 text-xs text-gray-400">
            Same measure, split by whether the account was made on 2.2.0. Legacy accounts count
            from the day they updated, not the day they signed up.
          </p>
          <div className="mt-4">
            <RateTable columns={DAY_COLUMNS([1, 3, 7, 14, 30])} rows={eraRows} />
          </div>
          <p className="mt-6 text-xs text-gray-400">
            {num(d.cohort_size)} people started in this range.
          </p>
        </div>
      </div>

      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <PanelTitle>Weekly cohorts</PanelTitle>
          <Segmented
            options={[
              { value: "opened", label: "Opened" },
              { value: "posted", label: "Posted" },
            ]}
            value={mode}
            onChange={setMode}
            ariaLabel="Weekly cohort measure"
          />
        </div>
        <p className="mt-1 text-xs text-gray-400">
          Rows are the week (Monday) people started. Column N is the share{" "}
          {mode === "opened" ? "active" : "who posted a shared clip"} in days 7N to 7N+6 after
          their day 0. Week 0 includes day 0. A cell fills in once the whole week has passed.
        </p>
        <div className="mt-4">
          <RateTable
            columns={Array.from({ length: 12 }, (_, k) => ({ key: k, label: `W${k}` }))}
            rows={weekRows}
            compact
            empty="Nobody started in this range."
          />
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------- onboarding

const STEP_OF = {
  posted_again: "of those past day 1",
};

function Onboarding({ d }) {
  const steps = d.steps ?? [];
  const funnel = (window) =>
    steps.map((s) => ({
      key: s.key,
      label: s.label,
      count: s[`done_${window}`],
      pctOfTop: s[`rate_${window}`],
      of: STEP_OF[s.key] ?? `of ${num(s[`eligible_${window}`])}`,
    }));
  const postedShare = d.cohort_size > 0 ? d.posted_ever / d.cohort_size : null;

  if (d.range.population === "legacy") {
    return (
      <NotYet>
        Legacy accounts signed up before 2.2.0, so they have no 2.2.0 onboarding. Switch the
        population to Everyone or New.
      </NotYet>
    );
  }

  return (
    <div className="space-y-8">
      <StatGrid cols={3}>
        <Stat label="Signed up" value={num(d.cohort_size)} def="New accounts made on 2.2.0 or later in this range." />
        <Stat
          label="Time to first clip"
          value={d.median_hours_to_first_clip == null ? "no data" : `${dec(d.median_hours_to_first_clip, 1)} h`}
          def="Median hours from signup to the first upload, among people who have posted."
        />
        <Stat label="Ever posted" value={pct(postedShare, 0)} def="Share of the cohort with at least one clip." />
      </StatGrid>
      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          <PanelTitle>Within 24 hours of signup</PanelTitle>
          <p className="mt-1 text-xs text-gray-400">Counts people who signed up at least a day ago.</p>
          <div className="mt-4">
            <Funnel steps={funnel("24h")} empty="Nobody in this range has had 24 hours yet." />
          </div>
        </div>
        <div>
          <PanelTitle>Within 7 days of signup</PanelTitle>
          <p className="mt-1 text-xs text-gray-400">Counts people who signed up at least a week ago.</p>
          <div className="mt-4">
            <Funnel steps={funnel("7d")} empty="Nobody in this range has had 7 days yet." />
          </div>
        </div>
      </div>
      <p className="text-xs text-gray-500">
        These steps come from the database: friendships, clips, messages and nudges. Posted again
        on day 1 means a clip on the signup day and on the next local day. Screen-by-screen
        funnels, like where people stop on the invite gate, live in{" "}
        {POSTHOG_URL ? (
          <a href={POSTHOG_URL} target="_blank" rel="noreferrer" className="font-semibold text-gray-700 underline decoration-gray-300 underline-offset-2">
            PostHog
          </a>
        ) : (
          "PostHog"
        )}
        .
      </p>
    </div>
  );
}

// -------------------------------------------------------------------- streaks

function Streaks({ d }) {
  const lost = useMemo(() => dayRows(d.lost_series), [d.lost_series]);
  const r = d.relights ?? {};

  return (
    <div className="space-y-8">
      <StatGrid cols={5}>
        <Stat label="Live streaks" value={num(d.live)} def="People whose streak hasn't ended yet, right now." />
        <Stat
          label="Active with a streak"
          value={pct(d.live_share_of_active, 0)}
          sub={`${num(d.active_with_live)} of ${num(d.active_7d)}`}
          def="Of people who opened the app in the last 7 days, the share with a live streak."
        />
        <Stat label="Streaks lost" value={num(d.lost_total)} def="Streaks of 2 or more that ended in this range. Someone who lost two counts once." />
        <Stat
          label="Relights"
          value={num(r.running)}
          sub={`${num(r.started_in_range)} started in range`}
          def="Relight attempts still running. The database forgets an attempt once it ends."
        />
        <Stat
          label={
            <>
              Relit streaks
              <Approx />
            </>
          }
          value={num(r.relit_live)}
          def="Live streaks longer than their run of posting days, which only a relight makes. PostHog's streak_relit event is the exact count."
        />
      </StatGrid>

      <div className="grid gap-8 lg:grid-cols-3">
        <ChartPanel title="Live streaks by length" def="Days in each live streak.">
          <Bars rows={d.live_distribution ?? []} xKey="bucket" yKey="count" yLabel="People" ariaLabel="Live streaks by length" />
        </ChartPanel>
        <ChartPanel title="Best streak ever" def="Each person's longest streak.">
          <Bars rows={d.max_distribution ?? []} xKey="bucket" yKey="count" yLabel="People" ariaLabel="Best streak per person" />
        </ChartPanel>
        <ChartPanel title="Streaks lost per day" def="Streaks of 2 or more that ended that day.">
          <TimeSeries rows={lost} series={[{ key: "lost", label: "Lost" }]} height={200} ariaLabel="Streaks lost per day" />
        </ChartPanel>
      </div>

      <div>
        <PanelTitle>Milestones</PanelTitle>
        <p className="mt-1 text-xs text-gray-400">
          Live: streaks at or past the milestone now. Ever: people whose best streak reached it.
        </p>
        <table className="mt-3 text-xs tabular-nums">
          <thead>
            <tr className="text-[10px] font-semibold uppercase tracking-[0.1em] text-gray-400">
              <th className="py-1 pr-6 text-left font-semibold">Days</th>
              <th className="py-1 pr-6 text-right font-semibold">Live</th>
              <th className="py-1 text-right font-semibold">Ever</th>
            </tr>
          </thead>
          <tbody>
            {(d.milestones ?? []).map((m) => (
              <tr key={m.milestone}>
                <td className="py-0.5 pr-6 text-gray-600">{m.milestone}</td>
                <td className="py-0.5 pr-6 text-right font-semibold">{num(m.live)}</td>
                <td className="py-0.5 text-right font-semibold">{num(m.ever)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// --------------------------------------------------------------------- nudges

function Nudges({ d }) {
  const rows = useMemo(() => dayRows(d.series), [d.series]);
  const hours = (d.by_hour ?? [])
    .filter((h) => h.rate != null)
    .map((h) => ({ ...h, label: String(h.hour) }));
  const split = (value) =>
    value ? `${pct(value.rate, 0)} of ${num(value.resolved)}` : "no data";

  return (
    <div className="space-y-8">
      <StatGrid cols={5}>
        <Stat label="Sent" value={num(d.sent)} sub={`by ${num(d.senders)} people`} def="Nudges sent in this range." />
        <Stat
          label="Answer rate"
          value={pct(d.answer_rate, 1)}
          sub={`${num(d.answered)} of ${num(d.resolved)}`}
          def="Answered, out of nudges that were answered or expired. Live ones are left out."
        />
        <Stat
          label="Time to answer"
          value={d.median_answer_minutes == null ? "no data" : `${dec(d.median_answer_minutes, 0)} min`}
          def="Median minutes from sending to the answering clip."
        />
        <Stat label="Expired" value={num(d.expired_unanswered)} def="Nudges that ran out with no answer." />
        <Stat label="Renudged" value={pct(d.renudge_rate, 1)} def="Share of nudges pinged again." />
      </StatGrid>

      <div className="grid gap-8 lg:grid-cols-3">
        <ChartPanel title="Sent and answered" def="Per day sent. A nudge answered the next day counts on the day it was sent.">
          <TimeSeries
            rows={rows}
            series={[
              { key: "sent", label: "Sent" },
              { key: "answered", label: "Answered" },
            ]}
            height={200}
            ariaLabel="Nudges sent and answered per day"
          />
        </ChartPanel>
        <ChartPanel title="Answer rate by hour sent" def="The sender's local hour, 0 to 23. Hours with no finished nudges are left out.">
          {hours.length ? (
            <Bars rows={hours} xKey="label" yKey="rate" yFormat={pctTick} yLabel="Answered" ariaLabel="Answer rate by hour the nudge was sent" />
          ) : (
            <NotYet>No finished nudges in this range.</NotYet>
          )}
        </ChartPanel>
        <div>
          <PanelTitle>What helps a nudge</PanelTitle>
          <p className="mt-0.5 text-[11px] text-gray-400">Answer rate of finished nudges, and how many there were.</p>
          <dl className="mt-3 space-y-1.5 text-sm">
            <Row label="Renudged" value={split(d.renudge?.with)} />
            <Row label="Not renudged" value={split(d.renudge?.without)} />
            <Row label="With a note" value={split(d.message?.with)} />
            <Row label="Without a note" value={split(d.message?.without)} />
          </dl>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------- chats

const KIND_LABELS = { text: "Text", moment: "Moment reply", nudge: "Nudge note", photo: "Photo" };

function Chats({ d }) {
  const rows = useMemo(() => dayRows(d.series), [d.series]);
  const total = d.messages || 0;
  const kinds = Object.entries(KIND_LABELS)
    .map(([key, label]) => ({
      kind: label,
      count: d.by_kind?.[key] ?? 0,
      pct: total > 0 ? (d.by_kind?.[key] ?? 0) / total : null,
    }))
    .sort((a, b) => b.count - a.count);
  const c = d.circles ?? {};
  const inv = d.invites ?? {};

  return (
    <div className="space-y-8">
      <StatGrid cols={5}>
        <Stat label="Messages" value={num(d.messages)} sub={`${num(d.by_kind?.dm)} in DMs, ${num(d.by_kind?.circle)} in circles`} def="Chat messages sent in this range, not counting system lines." />
        <Stat
          label="Active who chatted"
          value={pct(d.sender_share, 0)}
          sub={`${num(d.active_senders)} of ${num(d.active_users)}`}
          def="Of people who opened the app in this range, the share who sent a message."
        />
        <Stat label="Active chats" value={num((d.conversations?.dm ?? 0) + (d.conversations?.circle ?? 0))} sub={`${num(d.conversations?.dm)} DMs, ${num(d.conversations?.circle)} circles`} def="Chats with at least one message in this range." />
        <Stat label="Circles made" value={num(c.created)} def="New circles started in this range." />
        <Stat
          label="Active circles"
          value={num(c.active_7d)}
          sub={`of ${num(c.total)}`}
          def="Circles with a message in the 7 days ending on the last day."
        />
        <Stat
          label="In a circle"
          value={pct(d.users_in_circle_share, 0)}
          sub={`${num(d.users_in_circle)} of ${num(d.population)}`}
          def="Share of people in at least one circle now."
        />
        <Stat
          label="Invite accept rate"
          value={pct(inv.accept_rate, 0)}
          sub={`${num(inv.accepted)} accepted, ${num(inv.declined)} declined, ${num(inv.pending)} pending`}
          def="Circle invites sent in this range: accepted out of accepted plus declined."
        />
        <Stat
          label="Link joins"
          value={num(d.links?.joins_on_new)}
          sub={`${num(d.links?.created)} links made · ${num(d.links?.joins_all_time)} joins ever`}
          def="Joins on invite links made in this range. Links don't record when each join happened."
        />
        <Stat
          label="Link views to joins"
          value={pct(
            d.links?.views_on_new > 0 ? d.links.joins_on_new / d.links.views_on_new : null,
            0,
          )}
          sub={`${num(d.links?.views_on_new)} website views · ${num(d.links?.views_all_time)} ever`}
          def="Joins divided by website opens, for links made in this range. People who already have the app skip the website, so this is the rate for people new to MyLyfe. Views from link-preview bots aren't counted."
        />
      </StatGrid>

      <div className="grid gap-8 lg:grid-cols-3">
        <ChartPanel title="Messages per day" def="All chats, not counting system lines.">
          <TimeSeries rows={rows} series={[{ key: "total", label: "Messages" }]} height={200} ariaLabel="Messages per day" />
        </ChartPanel>
        <div>
          <PanelTitle>Message kinds</PanelTitle>
          <p className="mt-0.5 text-[11px] text-gray-400">Share of messages sent in this range.</p>
          <div className="mt-3">
            <RankedBars rows={kinds} labelKey="kind" valueKey="count" pctKey="pct" empty="No messages in this range." />
          </div>
        </div>
        <ChartPanel title="Circle sizes" def="Members per circle, for circles with someone in the population.">
          <Bars rows={c.sizes ?? []} xKey="bucket" yKey="count" yLabel="Circles" ariaLabel="Circles by member count" />
        </ChartPanel>
      </div>
    </div>
  );
}

// -------------------------------------------------------------------- friends

function Social({ d }) {
  const rows = useMemo(() => dayRows(d.series), [d.series]);
  return (
    <div className="space-y-8">
      <StatGrid cols={5}>
        <Stat label="Avg friends" value={dec(d.avg_friends, 1)} sub={`median ${num(d.median_friends)}`} def="Accepted friends per person, each pair counted once." />
        <Stat
          label="4+ friends"
          value={pct(d.connected_share, 0)}
          sub={`${num(d.connected)} people`}
          def="Share with 4 or more friends, the invite gate's target."
        />
        <Stat label="No friends" value={num(d.isolated)} def="People with no accepted friends." />
        <Stat label="Reactions" value={num(d.reactions)} def="Reactions left on clips in this range." />
        <Stat label="Favorites" value={num(d.favorites)} def="Clips saved as favorites in this range." />
      </StatGrid>

      <div className="grid gap-8 lg:grid-cols-3">
        <ChartPanel title="Friends per person" def="Right now, for everyone in the population.">
          <Bars rows={d.distribution ?? []} xKey="bucket" yKey="count" yLabel="People" ariaLabel="Friends per person" />
        </ChartPanel>
        <ChartPanel title="Reactions per day" def="Reactions left on clips each day.">
          <TimeSeries rows={rows} series={[{ key: "reactions", label: "Reactions" }]} height={200} ariaLabel="Reactions per day" />
        </ChartPanel>
        <ChartPanel title="Favorites per day" def="Clips saved as favorites each day.">
          <TimeSeries rows={rows} series={[{ key: "favorites", label: "Favorites" }]} height={200} ariaLabel="Favorites per day" />
        </ChartPanel>
      </div>

      <dl className="grid max-w-xl grid-cols-1 gap-x-8 gap-y-1.5 text-xs sm:grid-cols-3">
        <Row label="Friendships" value={num(d.friendships)} def="Pairs of friends with someone in the population." />
        <Row label="Self-friend rows" value={num(d.self_rows)} def="Rows where someone is their own friend. Ignored." />
        <Row label="One-sided pairs" value={num(d.half_pairs)} def="Friendships stored in one direction only. Counted once." />
      </dl>
    </div>
  );
}

// ------------------------------------------------------------------- montages

function Montages({ d }) {
  const by = Object.fromEntries((d.by_status ?? []).map((s) => [s.kind, s]));
  const personal = by.personal ?? {};
  const circle = by.circle ?? {};
  const v = d.views ?? {};

  if (!d.total) {
    return <NotYet>No monthly montages were due in this range.</NotYet>;
  }

  return (
    <StatGrid cols={4}>
      <Stat label="Personal ready" value={num(personal.ready)} sub={`${num(personal.skipped)} skipped, ${num(personal.failed)} failed`} def="Monthly montages for one person, by the day their month ended." />
      <Stat label="Circle ready" value={num(circle.ready)} sub={`${num(circle.skipped)} skipped, ${num(circle.failed)} failed`} def="Monthly montages for a circle." />
      <Stat label="Building" value={num((personal.building ?? 0) + (circle.building ?? 0))} def="Claimed by a job run and not finished." />
      <Stat label="Failed" value={num((personal.failed ?? 0) + (circle.failed ?? 0))} def="Gave up after the retry limit." />
      <Stat
        label="Opened"
        value={pct(v.view_rate, 0)}
        sub={`${num(v.viewed)} of ${num(v.notified)}`}
        def="Personal montages opened after their push. Circle montages don't record views."
      />
      <Stat
        label="Opened within 7 days"
        value={pct(v.view_rate_7d, 0)}
        sub={`${num(v.viewed_within_7d)} of ${num(v.notified_7d_ago)}`}
        def="Of pushes at least a week old, the share opened within 7 days."
      />
      <Stat
        label="Time to open"
        value={v.median_hours_to_view == null ? "no data" : `${dec(v.median_hours_to_view, 1)} h`}
        def="Median hours from the push to the first open."
      />
    </StatGrid>
  );
}

// --------------------------------------------------------------------- health

function Health({ d }) {
  const rows = useMemo(() => dayRows(d.failed_jobs_series), [d.failed_jobs_series]);
  const a = d.adoption ?? {};
  const p = d.population ?? {};

  return (
    <div className="space-y-8">
      <StatGrid cols={4}>
        <Stat label="Stuck uploads" value={num(d.stuck_jobs)} def="Upload jobs still processing after an hour." />
        <Stat label="Failed uploads" value={num(d.failed_jobs)} def="Upload jobs marked failed in this range." />
        <Stat label="Blocked clips" value={num(d.blocked_clips_in_range)} sub={`${num(d.blocked_clips)} ever`} def="Clips moderation blocked, uploaded in this range." />
        <Stat label="No timezone" value={num(d.missing_timezone)} sub={`${num(d.missing_timezone_all)} of all profiles`} def="People in the population with no timezone. Their days fall back to New York." />
        <Stat
          label="On 2.2.0+"
          value={pct(a.share, 0)}
          sub={`${num(a.on_v2)} of ${num(a.recent)}`}
          def="Of profiles that opened the app or posted in the last 7 days, the share on 2.2.0 or later. Older builds show up only by posting."
        />
        <Stat label="Population" value={num(p.total)} sub={`${num(p.new)} new, ${num(p.legacy)} legacy`} def="People counted on this dashboard with these controls." />
        <Stat label="Analytics off" value={num(p.opted_out)} def="Turned analytics off in Settings. Still counted here, never sent to PostHog." />
        <Stat label="Developers" value={num(p.developers)} def="Developer accounts in the 2.2.0 era. Left out unless ticked." />
      </StatGrid>
      <div className="max-w-md">
        <ChartPanel title="Failed uploads per day" def="By the day the job was last updated.">
          <TimeSeries rows={rows} series={[{ key: "failed", label: "Failed" }]} height={160} ariaLabel="Failed upload jobs per day" />
        </ChartPanel>
      </div>
    </div>
  );
}
