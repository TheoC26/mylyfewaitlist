"use client";

import { useState } from "react";
import { Big, Card, Delta, Loaded, NotYet, ViewTitle } from "../ui";
import {
  DayBars,
  Dial,
  Histogram,
  NudgeClock,
  Reach,
  ShareColumns,
  Spark,
  Split,
  dayTable,
} from "../charts";
import { avg, change, delta, num, oneIn, pct } from "../format";

/**
 * The page to open in the morning. One chart you can point at any metric, then
 * one card for each question worth asking daily, each linking to its full view.
 */

/** `cur` is the headline's key in pulse.current, `key` the one in the daily rows. */
const METRICS = [
  { key: "dau", cur: "avg_dau", label: "Active", unit: "people", per: "a day on average", def: "People who opened the app that day, in their own timezone." },
  { key: "posters", cur: "avg_posters", label: "Posting", unit: "posters", per: "a day on average", def: "People who posted a clip someone else can see that day." },
  { key: "clips", cur: "clips", label: "Clips", unit: "clips", per: "in total", def: "Clips by the day they were filmed. Blocked clips are left out." },
  { key: "messages", cur: "messages", label: "Messages", unit: "messages", per: "in total", def: "Chat messages sent. System lines are left out." },
  { key: "nudges", cur: "nudges", label: "Nudges", unit: "nudges", per: "in total", def: "Nudges sent that day." },
  { key: "new_users", cur: "new_users", label: "New people", unit: "new people", per: "in total", def: "Accounts made on 2.2.0 or later." },
];

const isAverage = (m) => m.cur.startsWith("avg_");

/** Below this a percent change is mostly noise, so it never makes the headline. */
const MIN_BASE = 20;

function biggestMove(d) {
  return METRICS.slice(1)
    .filter((m) => Number(d.previous?.[m.cur]) >= MIN_BASE)
    .map((m) => ({ ...m, change: change(d.current[m.cur], d.previous[m.cur]) }))
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change))[0];
}

/** Today's row, if the range ends today. */
const todayOf = (d) => d.series.find((r) => r.day === d.range.today);

/**
 * The page in one sentence. Normally that is the daily average. When today has
 * already passed every other day in the range, that is the news, and an average
 * would bury it.
 */
function Headline({ d }) {
  const days = d.range.days;
  const today = Number(todayOf(d)?.dau ?? 0);
  const others = d.series.filter((r) => r.day !== d.range.today).map((r) => Number(r.dau) || 0);
  if (today >= 10 && today > Math.max(0, ...others)) {
    return (
      <ViewTitle
        sub={`That is already the busiest of the last ${days} days. The average is ${avg(d.current.avg_dau)} a day.`}
      >
        {num(today)} people have opened MyLyfe today.
      </ViewTitle>
    );
  }

  const move = change(d.current.avg_dau, d.previous?.avg_dau);
  const mover = biggestMove(d);
  const people = Math.round(d.current.avg_dau);
  let sub = `Compared with the ${days} days before.`;
  if (mover && Math.abs(mover.change) >= 1) {
    sub = `Biggest move: ${mover.label.toLowerCase()}, ${mover.change > 0 ? "up" : "down"} ${Math.abs(mover.change).toFixed(0)}% on the ${days} days before.`;
  } else if (move == null) {
    sub = `Nothing to compare with in the ${days} days before.`;
  }
  return (
    <ViewTitle sub={sub}>
      {num(people)} {people === 1 ? "person opens" : "people open"} MyLyfe on an average day
      {move == null || Math.abs(move) < 0.5
        ? "."
        : `, ${move > 0 ? "up" : "down"} ${Math.abs(move).toFixed(0)}%.`}
    </ViewTitle>
  );
}

function Explorer({ d }) {
  const [key, setKey] = useState("dau");
  const metric = METRICS.find((m) => m.key === key);
  const value = (m) =>
    isAverage(m) ? avg(d.current[m.cur]) : num(d.current[m.cur]);
  // Today is still filling, so it would end every spark in a nosedive.
  const finished = d.series.filter((r) => r.day !== d.range.today);
  const today = todayOf(d);
  const move = (m) => change(d.current[m.cur], d.previous?.[m.cur]);

  return (
    <Card
      tone="ink"
      title={metric.label}
      def={`${metric.def} The striped bar is still filling.`}
      className="h-full"
      table={dayTable(d.series, metric.key, d.range.today, metric.label)}
    >
      <div className="flex flex-wrap items-center gap-3">
        <Big size="text-6xl" unit={`${metric.unit} ${metric.per}`}>
          {value(metric)}
        </Big>
        <Delta value={move(metric)} title={`Against the ${d.range.days} days before`} />
        {today && (
          <p className="ml-auto text-right">
            <span className="block text-2xl font-medium tracking-[-0.03em]">{num(today[metric.key])}</span>
            <span className="block text-xs text-[var(--soft)]">today so far</span>
          </p>
        )}
      </div>
      <DayBars
        rows={d.series}
        valueKey={metric.key}
        today={d.range.today}
        unit={metric.unit}
        height={190}
        color="var(--mint)"
      />
      <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
        {METRICS.map((m) => {
          const on = m.key === key;
          return (
            <button
              key={m.key}
              type="button"
              aria-pressed={on}
              onClick={() => setKey(m.key)}
              className={`min-w-0 rounded-2xl p-3 text-left transition-colors ${
                on ? "bg-[var(--mint)] text-[var(--ink)]" : "bg-[#262628] text-white hover:bg-[#333336]"
              }`}
            >
              <span className={`block truncate text-xs ${on ? "" : "text-[#a9a9ae]"}`}>{m.label}</span>
              <span className="mt-0.5 block text-lg font-medium tracking-[-0.02em]">{value(m)}</span>
              <span className={`block text-[11px] ${on ? "" : "text-[#a9a9ae]"}`}>{move(m) == null ? "\u00a0" : delta(move(m))}</span>
              <Spark values={finished.map((r) => Number(r[m.key]) || 0)} className="mt-1.5" />
            </button>
          );
        })}
      </div>
    </Card>
  );
}

/** Opens another view. Every overview card carries one. */
function More({ onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={children}
      title={children}
      className="grid size-8 place-items-center rounded-full border border-[var(--rule)]"
    >
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <path d="M2 10 10 2M4 2h6v6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

function ComeBack({ d, go }) {
  const points = d.curve ?? [];
  const [day, setDay] = useState(1);
  const point = points.find((p) => p.day === day);
  return (
    <Card
      tone="ink"
      className="h-full"
      title="Do they come back?"
      def="Of people who first opened 2.2.0 in this range, the share active on exactly that day afterwards. Only counts people whose day has ended."
      action={<More onClick={() => go("growth")}>See all retention</More>}
    >
      <Dial value={point?.rate} caption={`opened the app on day ${day}`} />
      <p className="mt-2 text-center text-xs text-[var(--soft)]">
        {point?.eligible ? `${num(point.retained)} of ${num(point.eligible)} people` : "Nobody has reached this day yet"}
      </p>
      <div className="mt-auto flex justify-center gap-1.5 pt-5">
        {points.map((p) => (
          <button
            key={p.day}
            type="button"
            aria-pressed={p.day === day}
            onClick={() => setDay(p.day)}
            className={`whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-medium sm:px-3 ${
              p.day === day ? "bg-[var(--lav)] text-[var(--ink)]" : "bg-[#262628] text-[#a9a9ae] hover:text-white"
            }`}
          >
            Day {p.day}
          </button>
        ))}
      </div>
    </Card>
  );
}

export const STEP_SHORT = {
  profile: "Joined",
  friend_1: "1 friend",
  friend_4: "4 friends",
  clip: "Clip",
  message: "Chat",
  nudge: "Nudge",
  posted_again: "Day 1 post",
};

/** Onboarding steps for ShareColumns. "Profile created" is always 100%, so it goes. */
export const stepItems = (steps, window) =>
  (steps ?? [])
    .filter((s) => s.key !== "profile")
    .map((s) => ({
      key: s.key,
      label: s.label,
      short: STEP_SHORT[s.key],
      value: s[`rate_${window}`],
      title: `${num(s[`done_${window}`])} of ${num(s[`eligible_${window}`])} people`,
    }));

function FirstDay({ d, go }) {
  const items = stepItems(d.steps, "24h");
  const known = items.some((i) => i.value != null);
  return (
    <Card
      className="h-full"
      title="What new people do on their first day"
      def="Share of new accounts that did each thing within 24 hours of signing up. Counts people who signed up at least a day ago. Lavender marks the lowest."
      action={<More onClick={() => go("growth")}>See all onboarding</More>}
    >
      {d.range.population === "legacy" ? (
        <NotYet>Legacy accounts signed up before 2.2.0, so there is no first day to show.</NotYet>
      ) : (
        <>
          <ShareColumns items={items} />
          {!known && (
            <p className="mt-4 text-sm">These fill in once somebody new has been here for 24 hours.</p>
          )}
        </>
      )}
    </Card>
  );
}

const KINDS = [
  ["text", "Text"],
  ["moment", "Moment replies"],
  ["nudge", "Nudge notes"],
  ["photo", "Photos"],
];
export const messageParts = (d) =>
  KINDS.map(([key, label]) => ({ label, value: d.by_kind?.[key] ?? 0 }));

function HealthStrip({ d, reports, go }) {
  const items = [
    { label: "Stuck uploads", value: num(d.stuck_jobs), bad: d.stuck_jobs > 0, to: "health" },
    { label: "Failed uploads", value: num(d.failed_jobs), bad: d.failed_jobs > 0, to: "health" },
    { label: "On 2.2.0 or later", value: pct(d.adoption?.share, 0), bad: false, to: "health" },
    { label: "Open reports", value: reports == null ? "no data" : num(reports), bad: reports > 0, to: "reports" },
  ];
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {items.map((item) => (
        <button
          key={item.label}
          type="button"
          onClick={() => go(item.to)}
          className="flex items-center gap-3 rounded-[22px] bg-white px-4 py-4 text-left sm:px-5"
        >
          <span
            className={`grid size-8 shrink-0 place-items-center rounded-full ${item.bad ? "bg-[#ffb199]" : "bg-[var(--mint)]"}`}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="var(--ink)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={item.bad ? "M7 3v5M7 11v.01" : "M3 7.5 6 10.5 11.5 4"} />
            </svg>
          </span>
          <span className="min-w-0">
            <span className="block text-xl font-medium leading-tight tracking-[-0.02em]">{item.value}</span>
            <span className="block text-xs text-[var(--muted)]">
              {item.label}
              {item.bad && <span className="sr-only">, needs a look</span>}
            </span>
          </span>
        </button>
      ))}
    </div>
  );
}

export default function Overview({ sections, reports, go }) {
  return (
    <div className="space-y-4">
      <Loaded entries={[sections.pulse]} height="h-[560px]">
        {(d) => (
          <>
            <Headline d={d} />
            <div className="grid gap-4 xl:grid-cols-3">
              <div className="min-w-0 xl:col-span-2">
                <Explorer d={d} />
              </div>
              <Card
                tone="mint"
                className="h-full"
                title="How often people come"
                def="Circle areas are to scale. Month is the last 28 days, week the last 7, and a day is the average over those 28 days, whatever range is picked above."
              >
                <div className="grid flex-1 place-items-center">
                  <Reach month={d.current.mau} week={d.current.wau} day={(d.current.stickiness ?? 0) * d.current.mau} />
                </div>
                <p className="mt-5 border-t border-[var(--rule)] pt-4 text-sm">
                  <strong className="font-semibold">{pct(d.current.stickiness, 1)} stickiness.</strong>{" "}
                  {oneIn(d.current.stickiness) &&
                    `On a given day, about ${oneIn(d.current.stickiness)} of this month's people show up.`}
                </p>
              </Card>
            </div>
          </>
        )}
      </Loaded>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2 [&>div]:h-full">
          <Loaded entries={[sections.onboarding]} height="h-80">
            {(d) => <FirstDay d={d} go={go} />}
          </Loaded>
        </div>
        <div className="min-w-0 [&>div]:h-full">
          <Loaded entries={[sections.retention]} height="h-80">
            {(d) => <ComeBack d={d} go={go} />}
          </Loaded>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3 [&>div>div]:h-full">
        <div className="min-w-0">
          <Loaded entries={[sections.nudges]} height="h-96">
            {(d) => (
              <Card
                className="h-full"
                title="When nudges work"
                def="Longer spokes mean more nudges sent that hour were answered, in the sender's local time. The best hour needs at least 10 finished nudges."
                action={<More onClick={() => go("habits")}>See all nudges</More>}
              >
                <NudgeClock hours={d.by_hour ?? []} />
                <p className="mt-auto pt-3 text-center text-sm text-[var(--muted)]">
                  {pct(d.answer_rate, 0)} answered overall
                </p>
              </Card>
            )}
          </Loaded>
        </div>
        <div className="min-w-0">
          <Loaded entries={[sections.streaks]} height="h-96">
            {(d) => (
              <Card
                tone="lav"
                className="h-full"
                title="Live streaks"
                def="People whose streak hasn't ended yet, right now, by how many days it has run."
                action={<More onClick={() => go("habits")}>See all streaks</More>}
              >
                <Big>{num(d.live)}</Big>
                <p className="mt-1 text-sm text-[var(--soft)]">
                  {pct(d.live_share_of_active, 0)} of people active this week have one
                </p>
                <div className="mt-auto pt-6">
                  <Histogram rows={d.live_distribution ?? []} unit="People, by days in the streak" />
                </div>
              </Card>
            )}
          </Loaded>
        </div>
        <div className="min-w-0">
          <Loaded entries={[sections.chats]} height="h-96">
            {(d) => (
              <Card
                className="h-full"
                title="What people send"
                def="Chat messages in this range by kind. System lines are left out."
                action={<More onClick={() => go("social")}>See all chats</More>}
              >
                <Big>{num(d.messages)}</Big>
                <p className="mb-6 mt-1 text-sm text-[var(--muted)]">
                  {pct(d.sender_share, 0)} of active people sent one
                </p>
                <div className="mt-auto">
                  <Split parts={messageParts(d)} empty="No messages in this range." />
                </div>
              </Card>
            )}
          </Loaded>
        </div>
      </div>

      <Loaded entries={[sections.health]} height="h-20">
        {(d) => <HealthStrip d={d} reports={reports} go={go} />}
      </Loaded>
    </div>
  );
}
