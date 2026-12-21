"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

/**
 * Loads the dashboard's nine sections, one request each, all in parallel.
 *
 * It lives above the views, so switching views never refetches and every view
 * reads the same numbers for the same filters.
 */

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
const DEFAULT_PREFS = { days: 30, tz: "America/New_York", population: "all", includeDevs: false };
const PREFS_KEY = "mylyfe_admin_overview_prefs_v2";
const STALE_AFTER_MS = 300_000;

export function useAnalytics(api, enabled, onAuthError) {
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  const [hydrated, setHydrated] = useState(false);
  const [reload, setReload] = useState({ n: 0, force: false });
  const [sections, setSections] = useState({});
  const loadedAt = useRef(0);
  const authError = useRef(onAuthError);
  authError.current = onAuthError;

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

  const savePrefs = useCallback((patch) => {
    setPrefs((p) => {
      const next = { ...p, ...patch };
      try {
        sessionStorage.setItem(PREFS_KEY, JSON.stringify(next));
      } catch {
        /* private mode: prefs just won't stick */
      }
      return next;
    });
    setReload((r) => ({ n: r.n, force: false }));
  }, []);

  const query = useMemo(
    () =>
      hydrated && enabled
        ? new URLSearchParams({
            days: String(prefs.days),
            tz: prefs.tz,
            population: prefs.population,
            includeDevs: prefs.includeDevs ? "1" : "0",
          }).toString()
        : null,
    [hydrated, enabled, prefs],
  );

  useEffect(() => {
    if (!query) return undefined;
    let live = true;
    setSections((prev) =>
      Object.fromEntries(SECTIONS.map((s) => [s, { ...prev[s], loading: true }])),
    );
    for (const section of SECTIONS) {
      api(`?section=${section}&${query}${reload.force ? "&refresh=1" : ""}`)
        .then((payload) => {
          if (live) setSections((p) => ({ ...p, [section]: { payload, error: "", loading: false } }));
        })
        .catch((e) => {
          if (!live) return;
          setSections((p) => ({
            ...p,
            [section]: { payload: p[section]?.payload, error: e.message, loading: false },
          }));
          if (e.message === "Wrong secret.") authError.current?.();
        });
    }
    return () => {
      live = false;
    };
  }, [api, query, reload]);

  const busy = SECTIONS.some((s) => sections[s]?.loading);
  useEffect(() => {
    if (!busy && query) loadedAt.current = Date.now();
  }, [busy, query]);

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

  const refresh = useCallback(() => setReload((r) => ({ n: r.n + 1, force: true })), []);
  const fixture = SECTIONS.some((s) => sections[s]?.payload?.fixture);

  return { sections, prefs, savePrefs, busy, refresh, fixture };
}
