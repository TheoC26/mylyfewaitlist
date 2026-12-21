"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Card, Segmented, ViewTitle } from "./ui";
import { num, relativeTime } from "./format";

/**
 * Clips and messages people reported in the app, one card per thing reported.
 *
 * The list is loaded by the shell, not here, because the sidebar shows how many
 * are open.
 */

export function useReports(api, enabled) {
  const [state, setState] = useState({ cases: null, error: "", fixture: false });

  const load = useCallback(async () => {
    try {
      const data = await api("");
      setState({ cases: data.cases, error: "", fixture: data.fixture });
    } catch (e) {
      setState((s) => ({ ...s, error: e.message }));
    }
  }, [api]);

  useEffect(() => {
    if (enabled) load();
  }, [enabled, load]);

  const act = useCallback(
    async (item, action) => {
      await api("", {
        method: "POST",
        body: JSON.stringify({ type: item.type, id: item.id, action }),
      });
      await load();
    },
    [api, load],
  );

  const open = state.cases?.filter((c) => c.state === "open").length ?? null;
  return { ...state, open, load, act };
}

const STATE_LABEL = {
  kept: "Left up",
  removed: "Taken down",
  gone: "Already deleted",
};
const ERRORS = {
  needs_migration:
    "The database can't record this yet. Run mylyfeserver/src/sql/add_report_resolution.sql in Supabase, then try again.",
  query_failed: "The database didn't accept that. The server log has the details.",
  not_configured: "This server is missing its Supabase or admin settings.",
};
const say = (code) => ERRORS[code] ?? code;

const ago = (iso) => {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days < 1) return relativeTime(iso);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};

const handle = (person) => (person ? `@${person.username}` : "a deleted account");

export default function Reports({ cases, error, fixture, act, load }) {
  const [show, setShow] = useState("open");
  const [type, setType] = useState("all");

  const ofType = (cases ?? []).filter((c) => type === "all" || c.type === type);
  const shown = ofType.filter((c) => (show === "open") === (c.state === "open"));
  const openCount = ofType.filter((c) => c.state === "open").length;

  return (
    <div>
      <ViewTitle sub="Clips and messages people reported in the app.">
        {cases == null
          ? "Reports"
          : openCount === 0
            ? "No reports waiting."
            : `${num(openCount)} ${openCount === 1 ? "report needs" : "reports need"} a decision.`}
      </ViewTitle>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented
          options={[
            { value: "open", label: "Open" },
            { value: "done", label: "Done" },
          ]}
          value={show}
          onChange={setShow}
          ariaLabel="Status"
        />
        <Segmented
          options={[
            { value: "all", label: "All" },
            { value: "clip", label: "Clips" },
            { value: "message", label: "Messages" },
          ]}
          value={type}
          onChange={setType}
          ariaLabel="Type"
        />
        {fixture && <span className="text-xs text-[var(--muted)]">Sample reports, not production.</span>}
      </div>

      {error && (
        <p role="alert" className="mb-4 text-sm text-[#b42318]">
          Could not load reports: {say(error)}{" "}
          <button type="button" onClick={load} className="font-medium underline underline-offset-2">
            Try again
          </button>
        </p>
      )}

      {cases == null ? (
        !error && <div role="status" aria-label="Loading" className="h-72 animate-pulse rounded-[28px] bg-white/70" />
      ) : shown.length === 0 ? (
        <Card tone={show === "open" ? "mint" : "white"} className="items-start py-12">
          <p className="text-xl font-medium tracking-[-0.02em]">
            {show === "open" ? "All clear." : "Nothing here yet."}
          </p>
          <p className="mt-1 text-sm text-[var(--soft)]">
            {show === "open" ? "New reports from the app show up here." : "Decisions you make will be listed here."}
          </p>
        </Card>
      ) : (
        <ul className="grid gap-4 xl:grid-cols-2">
          {shown.map((item) => (
            <li key={item.key} className="min-w-0">
              <Case item={item} act={act} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Case({ item, act }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const run = async (action) => {
    setBusy(true);
    setError("");
    try {
      await act(item, action);
    } catch (e) {
      if (mounted.current) setError(say(e.message));
    }
    if (mounted.current) {
      setBusy(false);
      setConfirming(false);
    }
  };

  const open = item.state === "open";

  return (
    <Card className="h-full">
      <div className="flex flex-1 flex-col gap-5 sm:flex-row">
        <Evidence item={item} />
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm">
              <strong className="font-semibold">{handle(item.owner)}</strong>
              <span className="block text-xs text-[var(--muted)]">
                {item.type === "clip" ? "Clip" : "Message"} reported {ago(item.latest)}
              </span>
            </p>
            {!open && (
              <span className="shrink-0 rounded-full bg-[var(--page)] px-2.5 py-1 text-xs font-medium">
                {STATE_LABEL[item.state]}
              </span>
            )}
          </div>

          <ul className="mt-4 space-y-3">
            {item.reports.slice(0, 3).map((r) => (
              <li key={r.id}>
                <p className="break-words text-[17px] font-medium leading-snug tracking-[-0.01em]">
                  &quot;{r.reason}&quot;
                </p>
                <p className="mt-0.5 text-xs text-[var(--muted)]">from {handle(r.by)}</p>
              </li>
            ))}
          </ul>
          {item.reports.length > 3 && (
            <p className="mt-2 text-xs text-[var(--muted)]">and {item.reports.length - 3} more</p>
          )}

          <div className="mt-4 flex flex-wrap gap-1.5 text-xs">
            {item.ownerReports > item.reports.length && (
              <span className="rounded-full bg-[#ffb199] px-2.5 py-1">
                {item.ownerReports} reports on this person in total
              </span>
            )}
            {item.flags.map((flag) => (
              <span key={flag} className="rounded-full bg-[var(--lav)] px-2.5 py-1">
                {flag}
              </span>
            ))}
          </div>

          <div className="mt-auto pt-5">
            {confirming ? (
              <div role="group" aria-label="Confirm">
                <p className="mb-2 text-sm">Take this message down? It can&apos;t be put back.</p>
                <div className="flex flex-wrap gap-2">
                  <Button primary disabled={busy} onClick={() => run("remove")}>
                    {busy ? "Working" : "Yes, take it down"}
                  </Button>
                  <Button disabled={busy} onClick={() => setConfirming(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : open ? (
              <div className="flex flex-wrap gap-2">
                {item.canRemove && (
                  <Button
                    primary
                    disabled={busy}
                    onClick={() => (item.type === "message" ? setConfirming(true) : run("remove"))}
                  >
                    {busy ? "Working" : "Take it down"}
                  </Button>
                )}
                <Button disabled={busy} onClick={() => run("keep")}>
                  Leave it up
                </Button>
              </div>
            ) : (
              item.canReopen && (
                <Button disabled={busy} onClick={() => run("reopen")}>
                  {item.state === "removed" ? "Put it back up" : "Reopen"}
                </Button>
              )
            )}
            {open && !item.canRemove && (
              <p className="mt-2 text-xs text-[var(--muted)]">
                The app can&apos;t unsend nudge notes, so this one can&apos;t be taken down.
              </p>
            )}
            {error && (
              <p role="alert" className="mt-2 text-xs text-[#b42318]">
                {error}
              </p>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}

function Button({ primary, ...props }) {
  return (
    <button
      type="button"
      {...props}
      className={`rounded-full px-4 py-2.5 text-sm font-medium disabled:opacity-40 ${
        primary ? "bg-[var(--ink)] text-white" : "border border-[#c9c9cd] bg-white"
      }`}
    />
  );
}

/** What was reported: the clip, or the message as it read when it was reported. */
function Evidence({ item }) {
  const { clip, message } = item;
  return (
    <div className="w-full shrink-0 space-y-3 sm:w-44">
      {clip ? (
        <video
          src={clip.video}
          poster={clip.poster ?? undefined}
          controls
          playsInline
          preload="none"
          aria-label={item.description ?? "Reported clip"}
          className="aspect-[9/16] max-h-80 w-full rounded-2xl bg-[var(--ink)] object-cover"
        />
      ) : (
        !message && (
          <div className="adm-stripes grid aspect-[9/16] max-h-80 w-full place-items-center rounded-2xl bg-[var(--page)]">
            <span className="rounded-full bg-white px-3 py-1 text-xs">No video left</span>
          </div>
        )
      )}
      {message?.photo && (
        // A plain img on purpose: next/image would copy reported photos into its cache.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={message.photo} alt="Reported message" className="w-full rounded-2xl" />
      )}
      {message?.body && (
        <p className="break-words rounded-2xl rounded-bl-md bg-[var(--page)] px-4 py-3 text-sm">{message.body}</p>
      )}
      {message && !message.body && !message.photo && !clip && (
        <p className="adm-stripes rounded-2xl bg-[var(--page)] px-4 py-6 text-center text-xs text-[var(--muted)]">
          No text in this message
        </p>
      )}
    </div>
  );
}
