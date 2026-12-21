"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Broadcast from "@/components/admin/Broadcast";
import Push from "@/components/admin/Push";
import Reports, { useReports } from "@/components/admin/Reports";
import { Segmented, ViewTitle } from "@/components/admin/ui";
import { num } from "@/components/admin/format";
import { useAnalytics } from "@/components/admin/useAnalytics";
import Overview from "@/components/admin/views/Overview";
import Growth from "@/components/admin/views/Growth";
import Habits from "@/components/admin/views/Habits";
import Social from "@/components/admin/views/Social";
import Health from "@/components/admin/views/Health";

const API_BASE = (process.env.NEXT_PUBLIC_MYLYFE_API_BASE || "").replace(/\/$/, "");
const POSTHOG_URL = process.env.NEXT_PUBLIC_POSTHOG_DASHBOARD_URL;
const SECRET_KEY = "mylyfe_admin_secret";

/**
 * Internal tool: how the app is doing, plus the reports people file in it.
 *
 * TWO BACKENDS, and the split matters. The dashboard and Reports are served by
 * this app, from /api/admin/*, which talks to Supabase directly. Email and Push
 * are served by mylyfeserver at NEXT_PUBLIC_MYLYFE_API_BASE. Nothing calls that
 * server until one of those two pages is open, so the dashboard works when it
 * isn't running.
 *
 * Auth is the CRON_SECRET, typed in and held in sessionStorage, never in the
 * URL, where it would end up in history, referrers and server logs.
 */

const STATS = [
  { id: "overview", label: "Overview", icon: "M2 8.5 8 3l6 5.5V14H2z", View: Overview },
  { id: "growth", label: "Growth", icon: "M2 13 6.5 8l3 3L14 4M10 4h4v4", View: Growth },
  { id: "habits", label: "Habits", icon: "M8 14c-3 0-5-2-5-4.6C3 6.5 6 5.6 7 2c3 1.5 6 4.3 6 7.4C13 12 11 14 8 14z", View: Habits },
  { id: "social", label: "Social", icon: "M2 3h12v8H8l-3.5 3v-3H2z", View: Social },
  { id: "health", label: "Health", icon: "M1.5 8H5l1.5-4 3 8L11 8h3.5", View: Health },
];
const REPORTS = { id: "reports", label: "Reports", icon: "M3 14.5V2h9l-2 3.5L12 9H3" };
const SEND = [
  { id: "email", label: "Email", icon: "M2 3.5h12v9H2zM2 4l6 5 6-5" },
  { id: "push", label: "Push", icon: "M4 11V7a4 4 0 0 1 8 0v4l1 1H3zM7 14.5h2" },
];
const VIEW_IDS = [...STATS, REPORTS, ...SEND].map((v) => v.id);

const RANGES = [
  { value: 7, label: "7 days" },
  { value: 30, label: "30 days" },
  { value: 90, label: "90 days" },
  { value: 365, label: "1 year" },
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

/** The open view lives in the URL hash, so a reload or the back button keeps it. */
function useView() {
  const [view, setView] = useState("overview");
  useEffect(() => {
    const read = () => {
      const id = window.location.hash.slice(1);
      setView(VIEW_IDS.includes(id) ? id : "overview");
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  // After the new view is on the page, or the browser keeps the old position.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view]);
  const go = useCallback((id) => {
    window.location.hash = id;
  }, []);
  return [view, go];
}

export default function AdminPage() {
  const [secret, setSecret] = useState("");
  const [authed, setAuthed] = useState(false);
  const [error, setError] = useState("");
  const [view, go] = useView();

  useEffect(() => {
    const saved = sessionStorage.getItem(SECRET_KEY);
    if (saved) {
      setSecret(saved);
      setAuthed(true);
    }
  }, []);

  const signOut = useCallback((message = "") => {
    sessionStorage.removeItem(SECRET_KEY);
    setAuthed(false);
    setError(message);
  }, []);

  const requestTo = useCallback(
    async (base, path, options = {}) => {
      let res;
      try {
        res = await fetch(`${base}${path}`, {
          ...options,
          headers: {
            "Content-Type": "application/json",
            "x-cron-secret": secret,
            ...(options.headers || {}),
          },
        });
      } catch {
        // The browser only says "Failed to fetch". Say which server it was.
        throw new Error(
          base
            ? `Can't reach the API server at ${base}. Start mylyfeserver, or point NEXT_PUBLIC_MYLYFE_API_BASE at one that is running.`
            : "Can't reach this site's server. Check that it is still running.",
        );
      }
      if (res.status === 401) throw new Error("Wrong secret.");
      if (!res.ok) {
        // The server names what it rejected; a bare status code would leave
        // "Request failed (400)" as the only clue about a bad payload.
        const detail = await res.json().catch(() => null);
        throw new Error(detail?.error || `Request failed (${res.status})`);
      }
      return res.json();
    },
    [secret],
  );

  const apis = useMemo(
    () => ({
      analytics: (path, options) => requestTo("", `/api/admin/analytics${path}`, options),
      reports: (path, options) => requestTo("", `/api/admin/reports${path}`, options),
      email: (path, options) => requestTo(API_BASE, `/api/waitlist/admin${path}`, options),
      push: (path, options) => requestTo(API_BASE, `/api/admin/push${path}`, options),
    }),
    [requestTo],
  );

  const analytics = useAnalytics(apis.analytics, authed, () => signOut("Wrong secret."));
  const reports = useReports(apis.reports, authed);

  if (!authed) {
    return (
      <main className="adm grid min-h-screen place-items-center px-6">
        <form
          className="w-full max-w-sm rounded-[28px] bg-white p-7"
          onSubmit={(e) => {
            e.preventDefault();
            sessionStorage.setItem(SECRET_KEY, secret);
            setError("");
            setAuthed(true);
          }}
        >
          <h1 className="text-2xl font-medium tracking-[-0.03em]">MyLyfe admin</h1>
          <label className="mt-6 block text-sm text-[var(--muted)]">
            Admin secret
            <input
              type="password"
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              placeholder="CRON_SECRET"
              className="mt-1.5 block w-full rounded-2xl border border-[#c9c9cd] px-4 py-3 text-base text-[var(--ink)]"
              autoComplete="off"
            />
          </label>
          <button type="submit" className="mt-3 w-full rounded-2xl bg-[var(--ink)] px-4 py-3.5 text-sm font-medium text-white">
            Enter
          </button>
          {error && (
            <p role="alert" className="mt-4 text-sm text-[#b42318]">
              {error}
            </p>
          )}
        </form>
      </main>
    );
  }

  const stat = STATS.find((v) => v.id === view);

  return (
    <div className="adm min-h-screen lg:flex">
      <Nav view={view} go={go} openReports={reports.open} />
      <main className="min-w-0 flex-1 px-4 pb-16 pt-5 sm:px-6 lg:pt-7">
        <div className="mx-auto max-w-[1320px]">
          {stat && (
            <>
              <Filters {...analytics} />
              <stat.View key={stat.id} sections={analytics.sections} reports={reports.open} go={go} />
              <Footnote />
            </>
          )}
          {view === "reports" && <Reports {...reports} />}
          {view === "email" && (
            <>
              <ViewTitle sub="Goes to the waitlist, the addresses people typed on this site.">Email</ViewTitle>
              <Signups api={apis.email} />
              <Broadcast api={apis.email} />
            </>
          )}
          {view === "push" && (
            <>
              <ViewTitle sub="Goes to people who have the app installed.">Push</ViewTitle>
              <Push api={apis.push} />
            </>
          )}
        </div>
      </main>
    </div>
  );
}

function Nav({ view, go, openReports }) {
  const item = ({ id, label, icon }, badge) => (
    <button
      key={id}
      type="button"
      aria-current={view === id ? "page" : undefined}
      onClick={() => go(id)}
      className={`flex shrink-0 items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
        view === id ? "bg-[var(--ink)] text-white" : "text-[var(--muted)] hover:text-[var(--ink)]"
      }`}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={icon} />
      </svg>
      {label}
      {badge > 0 && (
        <span className="relative ml-auto rounded-full bg-[#ffb199] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink)]">
          {badge}
          <span className="sr-only"> open</span>
        </span>
      )}
    </button>
  );
  return (
    <nav
      aria-label="Admin"
      className="flex gap-1 overflow-x-auto bg-white p-2 [scrollbar-width:none] lg:sticky lg:top-0 lg:h-screen lg:w-56 lg:shrink-0 lg:flex-col lg:p-4"
    >
      <p className="hidden px-3.5 pb-6 pt-3 text-xl font-semibold tracking-[-0.03em] lg:block">MyLyfe</p>
      {STATS.map((v) => item(v))}
      <span aria-hidden="true" className="mx-1 w-px shrink-0 bg-[var(--line)] lg:mx-3.5 lg:my-3 lg:h-px lg:w-auto" />
      {item(REPORTS, openReports)}
      <span aria-hidden="true" className="hidden flex-1 lg:block" />
      {SEND.map((v) => item(v))}
    </nav>
  );
}

function Filters({ prefs, savePrefs, busy, refresh, fixture, sections }) {
  const zones = useMemo(() => {
    let local = null;
    try {
      local = Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
      /* older browsers */
    }
    return [...new Set([...ZONES, local, prefs.tz].filter(Boolean))];
  }, [prefs.tz]);
  const developers = sections.health?.payload?.data?.population?.developers;

  return (
    <div className="mb-8 flex flex-wrap items-center gap-2.5">
      <Segmented options={RANGES} value={prefs.days} onChange={(days) => savePrefs({ days })} ariaLabel="Date range" />
      <Segmented options={POPULATIONS} value={prefs.population} onChange={(population) => savePrefs({ population })} ariaLabel="People" />
      <select
        aria-label="Timezone"
        value={prefs.tz}
        onChange={(e) => savePrefs({ tz: e.target.value })}
        className="h-10 rounded-full border-r-[12px] border-white bg-white pl-4 text-xs font-medium text-[var(--muted)]"
      >
        {zones.map((zone) => (
          <option key={zone} value={zone}>
            {zone.split("/").pop().replace(/_/g, " ")}
          </option>
        ))}
      </select>
      <label className="flex h-10 items-center gap-2 rounded-full bg-white px-4 text-xs font-medium text-[var(--muted)]">
        <input
          type="checkbox"
          checked={prefs.includeDevs}
          onChange={(e) => savePrefs({ includeDevs: e.target.checked })}
          className="accent-[var(--ink)]"
        />
        Include developers{developers != null ? ` (${developers})` : ""}
      </label>
      <div className="ml-auto flex items-center gap-4 text-xs font-medium text-[var(--muted)]">
        {fixture && <span className="rounded-full bg-[var(--lav)] px-3 py-1.5 text-[var(--ink)]">Sample data</span>}
        {POSTHOG_URL && (
          <a href={POSTHOG_URL} target="_blank" rel="noreferrer" className="hover:text-[var(--ink)]">
            PostHog
          </a>
        )}
        <button type="button" onClick={refresh} disabled={busy} className="hover:text-[var(--ink)] disabled:opacity-50">
          {busy ? "Loading" : "Refresh"}
        </button>
      </div>
    </div>
  );
}

function Footnote() {
  return (
    <p className="mt-8 flex max-w-3xl items-start gap-3 text-xs leading-relaxed text-[var(--muted)]">
      <span aria-hidden="true" className="adm-stripes mt-0.5 h-4 w-8 shrink-0 rounded-md bg-white" />
      <span>
        Stripes mean not finished yet, or the share that hasn&apos;t happened. These numbers count
        people who have opened 2.2.0 or later, from the day they first did. New accounts were made
        on 2.2.0, legacy ones are older. Percent changes compare with the same number of days before.
      </span>
    </p>
  );
}

function Signups({ api }) {
  const [signups, setSignups] = useState(null);
  useEffect(() => {
    api("/stats")
      .then((s) => setSignups(s.signups))
      .catch(() => {
        /* the composer below reports an unreachable server */
      });
  }, [api]);
  if (signups == null) return null;
  return <p className="-mt-3 mb-5 text-sm text-[var(--muted)]">{num(signups)} signups on the list.</p>;
}
