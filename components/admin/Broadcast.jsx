"use client";

import { useCallback, useEffect, useState } from "react";
import { Card } from "./ui";

const AUDIENCES = [
  { value: "all", label: "Everyone on the list" },
  { value: "first1000", label: "First 1,000 only" },
  { value: "no_video", label: "Haven't uploaded a video" },
  { value: "has_approved_video", label: "Have a video on the wall" },
];

/** Survives a reload, which the in-flight broadcast id previously did not. */
const IN_FLIGHT_KEY = "mylyfe_admin_broadcast_id";

export default function Broadcast({ api }) {
  const [subject, setSubject] = useState("");
  const [bodyMd, setBodyMd] = useState("");
  const [ctaLabel, setCtaLabel] = useState("");
  const [ctaHref, setCtaHref] = useState("");
  const [audience, setAudience] = useState("all");
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);
  const [history, setHistory] = useState([]);
  // The send being worked on: its id, and progress as the server reports it.
  // While this is set the composer is locked — the server sends the stored
  // copy, so an editable form would be lying about what goes out.
  const [active, setActive] = useState(null);

  const loadHistory = useCallback(async () => {
    try {
      setHistory((await api("/broadcasts")).broadcasts);
    } catch (e) {
      setStatus(e.message);
    }
  }, [api]);

  /** Load a broadcast into the composer, with its progress. */
  const open = useCallback(
    async (id) => {
      try {
        const b = await api(`/broadcasts/${id}`);
        setSubject(b.subject);
        setBodyMd(b.bodyMd);
        setCtaLabel(b.ctaLabel);
        setCtaHref(b.ctaHref);
        setAudience(b.audience);
        setActive(b);
        sessionStorage.setItem(IN_FLIGHT_KEY, id);
        return b;
      } catch (e) {
        setStatus(e.message);
        sessionStorage.removeItem(IN_FLIGHT_KEY);
        return null;
      }
    },
    [api],
  );

  useEffect(() => {
    loadHistory();
    // Pick the interrupted send back up after a reload — the case that caused
    // 200 people to be mailed twice on launch day.
    const id = sessionStorage.getItem(IN_FLIGHT_KEY);
    if (id) open(id);
  }, [loadHistory, open]);

  const discard = () => {
    sessionStorage.removeItem(IN_FLIGHT_KEY);
    setActive(null);
    setStatus("");
  };

  const payload = () => ({ subject, bodyMd, audience, ctaLabel, ctaHref });

  const sendTest = async () => {
    setSending(true);
    setStatus("Sending test…");
    try {
      const r = await api("/broadcast", {
        method: "POST",
        body: JSON.stringify({ ...payload(), testOnly: true }),
      });
      setStatus(r.ok ? `Test sent to ${r.to}.` : `Test failed: ${r.error}`);
    } catch (e) {
      setStatus(e.message);
    }
    setSending(false);
  };

  /**
   * Sent in chunks, in a loop, because a full send takes far longer than App
   * Runner will hold one request open.
   *
   * The id of the send in progress goes to sessionStorage before the first
   * chunk, not after the last. That ordering is the whole fix: it used to live
   * in a local variable, so a reload mid-send lost it, the next attempt opened
   * a fresh broadcast, and the people at the top of the list were mailed a
   * second time. The server now also skips anyone already mailed this subject
   * under any attempt, so even a lost id cannot duplicate.
   */
  const run = async (resumeId) => {
    setSending(true);
    let broadcastId = resumeId;
    let sent = 0;
    let failed = 0;

    try {
      for (;;) {
        const r = await api("/broadcast", {
          method: "POST",
          // Resuming sends the id ALONE: the server reads the stored copy and
          // ignores the composer, so the second half of the list cannot get a
          // different email from the first half.
          body: JSON.stringify(broadcastId ? { broadcastId } : payload()),
        });

        if (!broadcastId) {
          broadcastId = r.broadcastId;
          sessionStorage.setItem(IN_FLIGHT_KEY, broadcastId);
        }

        sent += r.sent;
        failed += r.failed;
        setActive((a) => ({
          ...(a ?? {}),
          id: broadcastId,
          subject: r.subject,
          total: r.total,
          mailed: r.mailed,
          remaining: r.remaining,
        }));
        setStatus(
          `Sending… ${r.mailed} of ${r.total}${failed ? ` · ${failed} failed` : ""}`,
        );
        if (r.remaining === 0) break;
      }

      setStatus(
        `Done — ${sent} sent this run${failed ? `, ${failed} failed` : ""}.`,
      );
      sessionStorage.removeItem(IN_FLIGHT_KEY);
      loadHistory();
    } catch (e) {
      setStatus(
        `Stopped: ${e.message} — press Resume to carry on. Nobody gets a second copy.`,
      );
      // Deliberately keeps the id in sessionStorage: this is exactly when it
      // is needed.
      if (broadcastId) open(broadcastId);
    }
    setSending(false);
  };

  const sendReal = async () => {
    if (
      !window.confirm(
        `Send "${subject}" to: ${AUDIENCES.find((a) => a.value === audience).label}?`,
      )
    ) {
      return;
    }
    run(null);
  };

  const ready = subject.trim() && bodyMd.trim();
  const locked = Boolean(active);
  const pct =
    active?.total > 0 ? Math.round((active.mailed / active.total) * 100) : 0;

  const field =
    "mt-1 block w-full rounded-2xl border border-[var(--line)] bg-white px-4 py-2.5 text-sm outline-none focus:border-[var(--ink)] disabled:bg-[var(--page)] disabled:text-[var(--muted)]";

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <Card>
        {active && (
          <div className="mb-6 rounded-2xl bg-[var(--page)] p-4">
            <p className="text-sm font-medium">
              {active.remaining === 0 ? "Finished" : "In progress"} ·{" "}
              {active.subject}
            </p>

            <div className="mt-3 h-1.5 w-full rounded-full bg-white">
              <div
                className="h-1.5 rounded-full bg-[var(--violet)] transition-[width] duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-[var(--muted)]">
              {(active.mailed ?? 0).toLocaleString()} of{" "}
              {(active.total ?? 0).toLocaleString()} emailed ({pct}%) ·{" "}
              {(active.remaining ?? 0).toLocaleString()} to go
              {active.failedByThisAttempt
                ? ` · ${active.failedByThisAttempt} failed`
                : ""}
            </p>

            <div className="mt-4 flex flex-wrap gap-3">
              {active.remaining > 0 && (
                <button
                  disabled={sending}
                  onClick={() => run(active.id)}
                  className="rounded-full bg-[var(--ink)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
                >
                  {sending ? "Sending…" : "Resume"}
                </button>
              )}
              <button
                disabled={sending}
                onClick={discard}
                className="rounded-full border border-[var(--line)] px-4 py-2 text-sm font-semibold disabled:opacity-40"
              >
                {active.remaining === 0 ? "Write a new one" : "Set aside"}
              </button>
            </div>

            <p className="mt-3 text-xs text-[var(--muted)]">
              Resume sends the copy saved with this broadcast, not what is in
              the boxes below — so everyone on the list gets the same email.
              Anyone already emailed this subject is skipped, including from
              earlier attempts.
            </p>
          </div>
        )}

        <label className="block text-sm font-medium">Subject</label>
        <input
          value={subject}
          disabled={locked}
          onChange={(e) => setSubject(e.target.value)}
          className={field}
        />

        <label className="mt-5 block text-sm font-medium">Body</label>
        <p className="text-xs text-[var(--muted)]">Blank lines become paragraphs.</p>
        <textarea
          value={bodyMd}
          disabled={locked}
          onChange={(e) => setBodyMd(e.target.value)}
          rows={10}
          className={field}
        />

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium">Button label</label>
            <input
              value={ctaLabel}
              disabled={locked}
              onChange={(e) => setCtaLabel(e.target.value)}
              placeholder="optional"
              className={field}
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Button link</label>
            <input
              value={ctaHref}
              disabled={locked}
              onChange={(e) => setCtaHref(e.target.value)}
              placeholder="https://…"
              className={field}
            />
          </div>
        </div>

        <label className="mt-5 block text-sm font-medium">Audience</label>
        <select
          value={audience}
          disabled={locked}
          onChange={(e) => setAudience(e.target.value)}
          className={field}
        >
          {AUDIENCES.map((a) => (
            <option key={a.value} value={a.value}>
              {a.label}
            </option>
          ))}
        </select>
        <p className="mt-1 text-xs text-[var(--muted)]">
          Anyone who unsubscribed is always excluded.
        </p>

        {!locked && (
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              disabled={!ready || sending}
              onClick={sendTest}
              className="rounded-full border border-[var(--line)] px-5 py-2.5 text-sm font-semibold disabled:opacity-40"
            >
              Send test to me
            </button>
            <button
              disabled={!ready || sending}
              onClick={sendReal}
              className="rounded-full bg-[var(--ink)] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
            >
              Send for real
            </button>
          </div>
        )}

        {status && <p className="mt-4 text-sm text-[var(--muted)]">{status}</p>}
      </Card>

      <Card className="self-start">
        <h2 className="text-sm font-medium">Recent sends</h2>
        {!history.length ? (
          <p className="mt-2 text-xs text-[var(--muted)]">None yet.</p>
        ) : (
          <ul className="mt-2 space-y-3">
            {history.map((b) => (
              <li key={b.id} className="text-xs">
                <p className="truncate font-medium text-black">{b.subject}</p>
                <p className="text-[var(--muted)]">
                  {b.sent_count} sent
                  {b.failed_count
                    ? `, ${b.failed_count} failed`
                    : ""} &middot; {b.sent_at ? "complete" : "in progress"}
                </p>
                {!b.sent_at && b.id !== active?.id && (
                  <button
                    disabled={sending}
                    onClick={() => open(b.id)}
                    className="mt-0.5 underline decoration-gray-300 disabled:opacity-40"
                  >
                    open &amp; resume
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
