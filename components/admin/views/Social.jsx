"use client";

import { Card, Loaded, NotYet, Row, Stat, Stats, ViewTitle } from "../ui";
import { DayBars, Histogram, Split, dayTable } from "../charts";
import { dec, num, pct } from "../format";
import { messageParts } from "./Overview";

function Chats({ d }) {
  const c = d.circles ?? {};
  const inv = d.invites ?? {};
  const l = d.links ?? {};
  const today = d.range.today;
  return (
    <div className="space-y-4">
      <Stats tone="ink">
        <Stat label="Messages" value={num(d.messages)} sub={`${num(d.by_kind?.dm)} in DMs, ${num(d.by_kind?.circle)} in circles`} def="Chat messages sent in this range, not counting system lines." />
        <Stat label="Active who chatted" value={pct(d.sender_share, 0)} sub={`${num(d.active_senders)} of ${num(d.active_users)}`} def="Of people who opened the app in this range, the share who sent a message." />
        <Stat label="Active chats" value={num((d.conversations?.dm ?? 0) + (d.conversations?.circle ?? 0))} sub={`${num(d.conversations?.dm)} DMs, ${num(d.conversations?.circle)} circles`} def="Chats with at least one message in this range." />
        <Stat label="Active circles" value={num(c.active_7d)} sub={`of ${num(c.total)}, ${num(c.created)} new`} def="Circles with a message in the 7 days ending on the last day. New ones were made in this range." />
        <Stat label="In a circle" value={pct(d.users_in_circle_share, 0)} sub={`${num(d.users_in_circle)} of ${num(d.population)}`} def="Share of people in at least one circle now." />
      </Stats>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2" title="Messages a day" def="All chats, not counting system lines." table={dayTable(d.series ?? [], "total", today, "Messages")}>
          <DayBars rows={d.series ?? []} valueKey="total" today={today} unit="messages" height={220} />
        </Card>
        <Card title="Kinds of message" def="Share of messages sent in this range.">
          <Split parts={messageParts(d)} empty="No messages in this range." />
        </Card>
        <Card title="Circle sizes" def="Members per circle, for circles with someone in the population.">
          <Histogram rows={c.sizes ?? []} unit="Circles, by members" />
        </Card>
        <Card className="lg:col-span-2" title="Invites" def="Circle invites and invite links made in this range.">
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
            <Stat label="Invites accepted" value={pct(inv.accept_rate, 0)} sub={`${num(inv.accepted)} yes, ${num(inv.declined)} no, ${num(inv.pending)} waiting`} def="Accepted out of accepted plus declined." />
            <Stat label="Joined by link" value={num(l.joins_on_new)} sub={`${num(l.created)} links made, ${num(l.joins_all_time)} joins ever`} def="Joins on links made in this range. Links don't record when each join happened." />
            <Stat
              label="Link views to joins"
              value={pct(l.views_on_new > 0 ? l.joins_on_new / l.views_on_new : null, 0)}
              sub={`${num(l.views_on_new)} website views, ${num(l.views_all_time)} ever`}
              def="Joins divided by website opens, for links made in this range. People who already have the app skip the website, so this is the rate for people new to MyLyfe. Link-preview bots aren't counted."
            />
          </div>
        </Card>
      </div>
    </div>
  );
}

function Friends({ d }) {
  const today = d.range.today;
  return (
    <div className="space-y-4">
      <Stats tone="mint">
        <Stat label="Average friends" value={dec(d.avg_friends, 1)} sub={`median ${num(d.median_friends)}`} def="Accepted friends per person, each pair counted once." />
        <Stat label="4 or more friends" value={pct(d.connected_share, 0)} sub={`${num(d.connected)} people`} def="The invite gate's target." />
        <Stat label="No friends" value={num(d.isolated)} def="People with no accepted friends." />
        <Stat label="Reactions" value={num(d.reactions)} def="Reactions left on clips in this range." />
        <Stat label="Favorites" value={num(d.favorites)} def="Clips saved as favorites in this range." />
      </Stats>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Friends per person" def="Right now, for everyone in the population.">
          <Histogram rows={d.distribution ?? []} unit="People, by friends" />
          <dl className="mt-5">
            <Row label="Friendships" value={num(d.friendships)} def="Pairs of friends with someone in the population." />
            <Row label="One-sided pairs" value={num(d.half_pairs)} def="Friendships stored in one direction only. Counted once." />
            <Row label="Self-friend rows" value={num(d.self_rows)} def="Rows where someone is their own friend. Ignored." />
          </dl>
        </Card>
        <Card title="Reactions a day" def="Reactions left on clips each day." table={dayTable(d.series ?? [], "reactions", today, "Reactions")}>
          <DayBars rows={d.series ?? []} valueKey="reactions" today={today} unit="reactions" height={250} />
        </Card>
        <Card title="Favorites a day" def="Clips saved as favorites each day." table={dayTable(d.series ?? [], "favorites", today, "Favorites")}>
          <DayBars rows={d.series ?? []} valueKey="favorites" today={today} unit="favorites" height={250} />
        </Card>
      </div>
    </div>
  );
}

function Montages({ d }) {
  if (!d.total) {
    return (
      <Card title="Monthly montages">
        <NotYet>No monthly montages were due in this range.</NotYet>
      </Card>
    );
  }
  const by = Object.fromEntries((d.by_status ?? []).map((s) => [s.kind, s]));
  const personal = by.personal ?? {};
  const circle = by.circle ?? {};
  const v = d.views ?? {};
  const both = (key) => num((personal[key] ?? 0) + (circle[key] ?? 0));
  return (
    <Card title="Monthly montages" def="By the day their month ended.">
      <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
        <Stat label="Personal ready" value={num(personal.ready)} sub={`${num(personal.skipped)} skipped, ${num(personal.failed)} failed`} />
        <Stat label="Circle ready" value={num(circle.ready)} sub={`${num(circle.skipped)} skipped, ${num(circle.failed)} failed`} />
        <Stat label="Building" value={both("building")} def="Claimed by a job run and not finished." />
        <Stat label="Failed" value={both("failed")} def="Gave up after the retry limit." />
        <Stat label="Opened" value={pct(v.view_rate, 0)} sub={`${num(v.viewed)} of ${num(v.notified)}`} def="Personal montages opened after their push. Circle montages don't record views." />
        <Stat label="Opened in 7 days" value={pct(v.view_rate_7d, 0)} sub={`${num(v.viewed_within_7d)} of ${num(v.notified_7d_ago)}`} def="Of pushes at least a week old, the share opened within 7 days." />
        <Stat label="Time to open" value={v.median_hours_to_view == null ? "no data" : `${dec(v.median_hours_to_view, 1)} h`} def="Median hours from the push to the first open." />
      </div>
    </Card>
  );
}

export default function Social({ sections }) {
  return (
    <div className="space-y-4">
      <ViewTitle sub="Chats, circles, friends and montages.">Social</ViewTitle>
      <Loaded entries={[sections.chats]} height="h-96">
        {(d) => <Chats d={d} />}
      </Loaded>
      <Loaded entries={[sections.social]} height="h-96">
        {(d) => <Friends d={d} />}
      </Loaded>
      <Loaded entries={[sections.montages]} height="h-48">
        {(d) => <Montages d={d} />}
      </Loaded>
    </div>
  );
}
