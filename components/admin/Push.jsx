"use client";

import { useCallback, useEffect, useState } from "react";
import { Card } from "./ui";

const PUSH_TITLE_MAX = 100;
const PUSH_BODY_MAX = 400;

/**
 * Push a notification to people who have the app.
 *
 * Two targets, because they answer two different needs. An audience send goes
 * to every device we can reach and is the only way to tell existing installs
 * that a new build exists — nothing in an app that is never opened announces
 * its own update. Picking people by hand covers the other case: sending one
 * notification to one device, usually this one, to photograph it.
 *
 * The audience send loops, feeding each response's cursor into the next
 * request, because the server hands back one page at a time. Unlike the email
 * broadcast there is no dedupe ledger behind it: the cursor makes an
 * interrupted run resumable, but starting over starts over, so send once.
 */
export default function Push({ api }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [target, setTarget] = useState("all");
  const [audiences, setAudiences] = useState({});
  const [counts, setCounts] = useState({});
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [picked, setPicked] = useState([]);
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);

  const loadAudiences = useCallback(async () => {
    try {
      const r = await api("/audiences");
      setAudiences(r.audiences);
      setCounts(r.counts);
    } catch (e) {
      setStatus(e.message);
    }
  }, [api]);

  useEffect(() => {
    loadAudiences();
  }, [loadAudiences]);

  // Debounced so typing a name is one request rather than one per keystroke.
  useEffect(() => {
    if (target !== "picked") return;
    const term = query.trim();
    if (!term) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        setResults((await api(`/users?q=${encodeURIComponent(term)}`)).users);
      } catch {
        setResults([]);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [query, target, api]);

  const toggle = (user) =>
    setPicked((current) =>
      current.some((p) => p.id === user.id)
        ? current.filter((p) => p.id !== user.id)
        : [...current, user],
    );

  const send = async () => {
    const label =
      target === "picked"
        ? `${picked.length} ${picked.length === 1 ? "person" : "people"}`
        : `${audiences[target]} — ${counts[target] ?? "?"} devices`;

    if (!window.confirm(`Push "${title}" to ${label}?\n\nThis cannot be undone.`)) {
      return;
    }

    setSending(true);
    setStatus("Sending…");

    let sent = 0;
    let failed = 0;
    let dead = 0;
    let unreachable = [];

    try {
      if (target === "picked") {
        const r = await api("/send", {
          method: "POST",
          body: JSON.stringify({ title, body, userIds: picked.map((p) => p.id) }),
        });
        sent = r.sent;
        failed = r.failed;
        dead = r.deadCleared;
        unreachable = r.noToken;
      } else {
        let cursor = null;
        for (;;) {
          const r = await api("/send", {
            method: "POST",
            body: JSON.stringify({ title, body, audience: target, cursor }),
          });
          sent += r.sent;
          failed += r.failed;
          dead += r.deadCleared;
          setStatus(`Sent ${sent}…`);
          if (!r.nextCursor) break;
          cursor = r.nextCursor;
        }
      }

      setStatus(
        [
          `Done — ${sent} delivered to Expo`,
          failed ? `${failed} failed` : "",
          dead ? `${dead} dead tokens cleared` : "",
          unreachable.length ? `no app installed: ${unreachable.join(", ")}` : "",
        ]
          .filter(Boolean)
          .join(" · "),
      );
      // Dead tokens shrink the audience; keep the header counts honest.
      loadAudiences();
    } catch (e) {
      setStatus(`Stopped after ${sent}: ${e.message}`);
    }

    setSending(false);
  };

  const ready =
    title.trim() &&
    body.trim() &&
    (target !== "picked" || picked.length > 0) &&
    (target === "picked" || counts[target] > 0);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <Card>
        <label className="block text-sm font-medium">Title</label>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={PUSH_TITLE_MAX}
          placeholder="MyLyfe just launched 🎉"
          className="mt-1 block w-full rounded-2xl border border-[var(--line)] bg-white px-4 py-2.5 text-sm outline-none focus:border-[var(--ink)]"
        />

        <label className="mt-5 block text-sm font-medium">Message</label>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={PUSH_BODY_MAX}
          rows={3}
          placeholder="Head to the App Store and update to the new version."
          className="mt-1 block w-full rounded-2xl border border-[var(--line)] bg-white px-4 py-2.5 text-sm outline-none focus:border-[var(--ink)]"
        />
        <p className="mt-1 text-xs text-[var(--muted)]">
          {body.length}/{PUSH_BODY_MAX}. Tapping opens the app — old builds
          can&rsquo;t deep-link to the App Store, so say where to go.
        </p>

        <label className="mt-5 block text-sm font-medium">Send to</label>
        <select
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          className="mt-1 block w-full rounded-2xl border border-[var(--line)] bg-white px-4 py-2.5 text-sm outline-none focus:border-[var(--ink)]"
        >
          {Object.entries(audiences).map(([value, label]) => (
            <option key={value} value={value}>
              {label} ({counts[value] ?? 0})
            </option>
          ))}
          <option value="picked">Specific people…</option>
        </select>

        {target === "picked" && (
          <div className="mt-4">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by username or name"
              className="block w-full rounded-2xl border border-[var(--line)] bg-white px-4 py-2.5 text-sm outline-none focus:border-[var(--ink)]"
              autoComplete="off"
            />

            {results.length > 0 && (
              <ul className="mt-2 divide-y divide-gray-100 overflow-hidden rounded-2xl border border-[var(--line)]">
                {results.map((u) => {
                  const on = picked.some((p) => p.id === u.id);
                  return (
                    <li key={u.id}>
                      <button
                        onClick={() => toggle(u)}
                        disabled={!u.hasToken}
                        className="flex w-full items-center justify-between px-3 py-2 text-left text-sm disabled:opacity-40"
                      >
                        <span>
                          <span className="font-medium">
                            {u.username || "(no username)"}
                          </span>
                          {u.name && (
                            <span className="text-[var(--muted)]"> · {u.name}</span>
                          )}
                          {u.is_developer && (
                            <span className="text-[var(--muted)]"> · dev</span>
                          )}
                        </span>
                        <span className="text-xs text-[var(--muted)]">
                          {!u.hasToken ? "no device" : on ? "selected" : "add"}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {picked.length > 0 && (
              <p className="mt-2 text-xs text-[var(--muted)]">
                Sending to {picked.map((p) => p.username || p.id).join(", ")}.{" "}
                <button
                  onClick={() => setPicked([])}
                  className="underline decoration-gray-300"
                >
                  clear
                </button>
              </p>
            )}
          </div>
        )}

        <div className="mt-6">
          <button
            disabled={!ready || sending}
            onClick={send}
            className="rounded-full bg-[var(--ink)] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
          >
            {sending ? "Sending…" : "Send push"}
          </button>
        </div>

        {status && <p className="mt-4 text-sm text-[var(--muted)]">{status}</p>}
      </Card>

      <Card className="self-start">
        <h2 className="text-sm font-medium">Preview</h2>
        <div className="mt-2 rounded-xl bg-gray-100 p-3">
          <p className="text-[11px] uppercase tracking-wide text-[var(--muted)]">
            MyLyfe &middot; now
          </p>
          <p className="mt-1 break-words text-sm font-medium">
            {title || "Title"}
          </p>
          <p className="break-words text-sm text-[var(--muted)]">
            {body || "Message"}
          </p>
        </div>
        <p className="mt-3 text-xs text-[var(--muted)]">
          Only devices that granted notification permission and have a saved
          token are counted. Tokens Expo reports as dead are cleared as we go.
        </p>
      </Card>
    </div>
  );
}
