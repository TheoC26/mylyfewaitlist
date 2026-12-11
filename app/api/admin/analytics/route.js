import { assertAdmin } from "@/lib/adminAuth";
import { isConfigured } from "@/lib/supabaseAdmin";
import { SECTIONS, loadSection } from "@/lib/analytics/read";
import { fixtureEnabled, loadFixtureSection } from "@/lib/analytics/fixture";
import { isValidTimeZone, trailingRange } from "@/lib/analytics/time";

/**
 * Product analytics for the admin Overview tab, one section per request.
 *
 *   GET /api/admin/analytics?section=pulse&days=30&tz=America/New_York
 *       &population=all&includeDevs=0[&refresh=1]
 *
 * Each section is one SQL function in Postgres, see lib/analytics/read.js, so
 * the page asks for all nine at once and draws each as it lands. A slow
 * section no longer holds up the rest.
 *
 * Read-only, aggregates only, no PII.
 */

// The service-role client is Node-only, and a cached response here would be a
// dashboard that stops updating.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULTS = { days: 30, tz: "America/New_York", population: "all" };
const ALLOWED_DAYS = new Set([7, 30, 90, 365]);
const POPULATIONS = new Set(["all", "new", "legacy"]);

const FRESH_MS = 60_000;
const STALE_MS = 600_000;
// Nine sections times a handful of control combinations. Payloads are a few
// kilobytes each.
const MAX_ENTRIES = 120;

/**
 * Stale-while-revalidate, keyed on the section and its normalized params.
 *
 * The shared `inflight` promise means two people opening the tab at once, or
 * one person refocusing it, cause one query per section rather than one each.
 */
const cache = new Map();

function parseParams(url) {
  const q = url.searchParams;

  const section = q.get("section");
  if (!SECTIONS.includes(section)) return { error: "invalid_section" };

  let days = DEFAULTS.days;
  if (q.get("days") != null) {
    days = Number(q.get("days"));
    if (!ALLOWED_DAYS.has(days)) return { error: "invalid_days" };
  }

  const tz = q.get("tz") ?? DEFAULTS.tz;
  if (!isValidTimeZone(tz)) return { error: "invalid_timezone" };

  const population = q.get("population") ?? DEFAULTS.population;
  if (!POPULATIONS.has(population)) return { error: "invalid_population" };

  return {
    section,
    params: { days, tz, population, includeDevs: q.get("includeDevs") === "1" },
    refresh: q.get("refresh") === "1",
  };
}

async function compute(section, params) {
  const startedAt = Date.now();
  const fixture = fixtureEnabled();
  const data = fixture
    ? await loadFixtureSection(section, params)
    : await loadSection(section, { ...params, ...trailingRange(params.days, params.tz) });
  return {
    section,
    data,
    fixture,
    generatedAt: new Date().toISOString(),
    computeMs: Date.now() - startedAt,
  };
}

function evictOldest() {
  while (cache.size > MAX_ENTRIES) {
    let oldestKey = null;
    let oldestAt = Infinity;
    for (const [key, entry] of cache) {
      if (entry.at < oldestAt) {
        oldestAt = entry.at;
        oldestKey = key;
      }
    }
    cache.delete(oldestKey);
  }
}

async function load(key, section, params, refresh) {
  const entry = cache.get(key);
  const age = entry ? Date.now() - entry.at : Infinity;

  if (entry && !refresh && age < FRESH_MS) {
    return { payload: entry.payload, cacheAgeMs: age };
  }

  if (entry && !refresh && age < STALE_MS) {
    // Serve the stale copy now and refresh behind it, once.
    if (!entry.inflight) {
      entry.inflight = compute(section, params)
        .then((payload) => {
          cache.set(key, { payload, at: Date.now(), inflight: null });
          evictOldest();
        })
        .catch((err) => {
          console.error(`[analytics] background refresh of ${section} failed:`, err.message);
          entry.inflight = null;
        });
    }
    return { payload: entry.payload, cacheAgeMs: age };
  }

  if (entry?.inflight) {
    await entry.inflight;
    const fresh = cache.get(key);
    if (fresh) return { payload: fresh.payload, cacheAgeMs: Date.now() - fresh.at };
  }

  const payload = await compute(section, params);
  cache.set(key, { payload, at: Date.now(), inflight: null });
  evictOldest();
  return { payload, cacheAgeMs: 0 };
}

export async function GET(req) {
  const denied = assertAdmin(req);
  if (denied) return denied;

  if (!fixtureEnabled() && !isConfigured) {
    console.error(
      "[analytics] NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not set.",
    );
    return Response.json({ error: "not_configured" }, { status: 503 });
  }

  const parsed = parseParams(new URL(req.url));
  if (parsed.error) return Response.json({ error: parsed.error }, { status: 400 });

  const { section, params, refresh } = parsed;
  const key = JSON.stringify([section, params]);

  try {
    const { payload, cacheAgeMs } = await load(key, section, params, refresh);
    return Response.json({ ...payload, cacheAgeMs });
  } catch (err) {
    // The real message can carry query detail; log it, don't ship it. The
    // admin page shows `error` as is.
    console.error(`[analytics] ${section} failed:`, err);
    return Response.json({ error: "query_failed" }, { status: 503 });
  }
}
