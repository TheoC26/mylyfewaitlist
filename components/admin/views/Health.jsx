"use client";

import { Card, Loaded, Stat, Stats, ViewTitle } from "../ui";
import { DayBars, dayTable } from "../charts";
import { num, pct } from "../format";

export default function Health({ sections }) {
  return (
    <div className="space-y-4">
      <ViewTitle sub="Uploads, app versions, and who these numbers count.">Health</ViewTitle>
      <Loaded entries={[sections.health]} height="h-96">
        {(d) => {
          const a = d.adoption ?? {};
          const p = d.population ?? {};
          return (
            <div className="space-y-4">
              <Stats tone="ink" cols="lg:grid-cols-4">
                <Stat label="Stuck uploads" value={num(d.stuck_jobs)} def="Upload jobs still processing after an hour." />
                <Stat label="Failed uploads" value={num(d.failed_jobs)} def="Upload jobs marked failed in this range." />
                <Stat label="Blocked clips" value={num(d.blocked_clips_in_range)} sub={`${num(d.blocked_clips)} ever`} def="Clips moderation blocked, uploaded in this range." />
                <Stat label="On 2.2.0 or later" value={pct(a.share, 0)} sub={`${num(a.on_v2)} of ${num(a.recent)}`} def="Of profiles that opened the app or posted in the last 7 days. Older builds show up only by posting." />
              </Stats>
              <Card title="Failed uploads a day" def="By the day the job was last updated." table={dayTable(d.failed_jobs_series ?? [], "failed", d.range.today, "Failed")}>
                <DayBars rows={d.failed_jobs_series ?? []} valueKey="failed" today={d.range.today} unit="failed uploads" />
              </Card>
              <Stats cols="lg:grid-cols-4">
                <Stat label="People counted" value={num(p.total)} sub={`${num(p.new)} new, ${num(p.legacy)} legacy`} def="Everyone on this dashboard with these filters." />
                <Stat label="Analytics off" value={num(p.opted_out)} def="Turned analytics off in Settings. Still counted here, never sent to PostHog." />
                <Stat label="Developers" value={num(p.developers)} def="Developer accounts in the 2.2.0 era. Left out unless you include them." />
                <Stat label="No timezone" value={num(d.missing_timezone)} sub={`${num(d.missing_timezone_all)} of all profiles`} def="People with no timezone. Their days fall back to New York." />
              </Stats>
            </div>
          );
        }}
      </Loaded>
    </div>
  );
}
