import { assertAdmin } from "@/lib/adminAuth";
import { isConfigured } from "@/lib/supabaseAdmin";
import { fixtureEnabled } from "@/lib/analytics/fixture";
import { actOnFixture, listFixtureCases } from "@/lib/reports/fixture";
import { ReportError, act, listCases } from "@/lib/reports/store";

/**
 * Reported clips and messages from the app, for the admin Reports page.
 *
 *   GET   every case, newest first
 *   POST  { type: "clip" | "message", id, action: "keep" | "remove" | "reopen" }
 *
 * Unlike /api/admin/analytics this returns usernames and reported content, so
 * nothing here is cached.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { headers: { "Cache-Control": "no-store" } };
const TYPES = new Set(["clip", "message"]);
const ACTIONS = new Set(["keep", "remove", "reopen"]);
const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

function gate(req) {
  const denied = assertAdmin(req);
  if (denied) return denied;
  if (!fixtureEnabled() && !isConfigured) {
    console.error("[reports] NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not set.");
    return Response.json({ error: "not_configured" }, { status: 503 });
  }
  return null;
}

function fail(err) {
  if (err instanceof ReportError) {
    return Response.json({ error: err.message }, { status: err.status });
  }
  // The real message can carry query detail; log it, don't ship it.
  console.error("[reports] failed:", err);
  return Response.json({ error: "query_failed" }, { status: 503 });
}

export async function GET(req) {
  const denied = gate(req);
  if (denied) return denied;
  try {
    const fixture = fixtureEnabled();
    return Response.json({ cases: fixture ? listFixtureCases() : await listCases(), fixture }, NO_STORE);
  } catch (err) {
    return fail(err);
  }
}

export async function POST(req) {
  const denied = gate(req);
  if (denied) return denied;

  const body = await req.json().catch(() => null);
  const { type, id, action } = body ?? {};
  const fixture = fixtureEnabled();
  if (
    !TYPES.has(type) ||
    !ACTIONS.has(action) ||
    typeof id !== "string" ||
    !(fixture || UUID.test(id))
  ) {
    return Response.json({ error: "invalid_request" }, { status: 400 });
  }

  try {
    if (fixture) actOnFixture({ type, id, action });
    else await act({ type, id, action });
    return Response.json({ ok: true }, NO_STORE);
  } catch (err) {
    return fail(err);
  }
}
