"use client";

import { Card, Loaded, NotYet, Row, Stat, Stats, ViewTitle } from "../ui";
import { DayBars, Histogram, Lines, NudgeClock, dayPoints, dayTable } from "../charts";
import { dayLabel, dec, num, parseDay, pct } from "../format";

const split = (v) => (v ? `${pct(v.rate, 0)} of ${num(v.resolved)}` : "no data");

function Streaks({ d }) {
  const r = d.relights ?? {};
  return (
    <div className="space-y-4">
      <Stats tone="lav">
        <Stat label="Live streaks" value={num(d.live)} def="People whose streak hasn't ended yet, right now." />
        <Stat label="Active with one" value={pct(d.live_share_of_active, 0)} sub={`${num(d.active_with_live)} of ${num(d.active_7d)}`} def="Of people who opened the app in the last 7 days, the share with a live streak." />
        <Stat label="Lost" value={num(d.lost_total)} def="Streaks of 2 or more that ended in this range. Someone who lost two counts once." />
        <Stat label="Relights running" value={num(r.running)} sub={`${num(r.started_in_range)} started in range`} def="Relight attempts still going. The database forgets an attempt once it ends." />
        <Stat label="Relit, roughly" value={num(r.relit_live)} def="Live streaks longer than their run of posting days, which only a relight makes. This is inferred. PostHog's streak_relit event is the exact count." />
      </Stats>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Live streaks" def="Days in each live streak.">
          <Histogram rows={d.live_distribution ?? []} unit="People, by days" />
        </Card>
        <Card title="Best streak ever" def="Each person's longest streak.">
          <Histogram rows={d.max_distribution ?? []} unit="People, by days" />
        </Card>
        <Card title="Milestones" def="Live: streaks at or past the milestone now. Ever: people whose best streak reached it.">
          <table className="w-full text-sm tabular-nums">
            <thead>
              <tr className="text-xs text-[var(--muted)]">
                <th scope="col" className="pb-1 text-left font-normal">Days</th>
                <th scope="col" className="pb-1 text-right font-normal">Live</th>
                <th scope="col" className="pb-1 text-right font-normal">Ever</th>
              </tr>
            </thead>
            <tbody>
              {(d.milestones ?? []).map((m) => (
                <tr key={m.milestone} className="border-t border-[var(--rule)]">
                  <td className="py-1.5">{m.milestone}</td>
                  <td className="py-1.5 text-right font-medium">{num(m.live)}</td>
                  <td className="py-1.5 text-right font-medium">{num(m.ever)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
      <Card title="Streaks lost" def="Streaks of 2 or more that ended that day." table={dayTable(d.lost_series ?? [], "lost", d.range.today, "Lost")}>
        <DayBars rows={d.lost_series ?? []} valueKey="lost" today={d.range.today} unit="streaks lost" height={140} />
      </Card>
    </div>
  );
}

function Nudges({ d }) {
  return (
    <div className="space-y-4">
      <Stats tone="ink">
        <Stat label="Nudges sent" value={num(d.sent)} sub={`by ${num(d.senders)} people`} def="Nudges sent in this range." />
        <Stat label="Answered" value={pct(d.answer_rate, 1)} sub={`${num(d.answered)} of ${num(d.resolved)}`} def="Answered, out of nudges that were answered or expired. Live ones are left out." />
        <Stat label="Time to answer" value={d.median_answer_minutes == null ? "no data" : `${dec(d.median_answer_minutes, 0)} min`} def="Median minutes from sending to the answering clip." />
        <Stat label="Expired" value={num(d.expired_unanswered)} def="Nudges that ran out with no answer." />
        <Stat label="Renudged" value={pct(d.renudge_rate, 1)} def="Share of nudges pinged again." />
      </Stats>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card
          className="lg:col-span-2"
          title="Sent and answered"
          def="Per day sent. A nudge answered the next day counts on the day it was sent."
          table={{ columns: ["Day", "Sent", "Answered"], rows: [...(d.series ?? [])].reverse().map((r) => [dayLabel(parseDay(r.day)), num(r.sent), num(r.answered)]) }}
        >
          <Lines
            points={dayPoints(d.series ?? [], d.range.today)}
            series={[
              { key: "sent", label: "Sent" },
              { key: "answered", label: "Answered" },
            ]}
            height={280}
            ariaLabel="Nudges sent and answered per day"
          />
        </Card>
        <Card title="Best time to nudge" def="Answer rate by the sender's local hour. The best hour needs at least 10 finished nudges.">
          {(d.by_hour ?? []).some((h) => h.rate != null) ? (
            <NudgeClock hours={d.by_hour} />
          ) : (
            <NotYet>No finished nudges in this range.</NotYet>
          )}
        </Card>
      </div>
      <Card title="What helps a nudge get answered" def="Answer rate of finished nudges, and how many there were.">
        <dl className="grid gap-x-12 sm:grid-cols-2">
          <div>
            <Row label="Renudged" value={split(d.renudge?.with)} />
            <Row label="Not renudged" value={split(d.renudge?.without)} />
          </div>
          <div>
            <Row label="With a note" value={split(d.message?.with)} />
            <Row label="Without a note" value={split(d.message?.without)} />
          </div>
        </dl>
      </Card>
    </div>
  );
}

export default function Habits({ sections }) {
  return (
    <div className="space-y-4">
      <ViewTitle sub="Streaks and nudges, the two things that pull people back each day.">Habits</ViewTitle>
      <Loaded entries={[sections.streaks]} height="h-96">
        {(d) => <Streaks d={d} />}
      </Loaded>
      <Loaded entries={[sections.nudges]} height="h-96">
        {(d) => <Nudges d={d} />}
      </Loaded>
    </div>
  );
}
