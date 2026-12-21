import "server-only";
import { supabaseAdmin } from "../supabaseAdmin.js";
import { buildCases } from "./cases.js";

/**
 * Reports people file in the app, and what an admin can do about them.
 *
 * Two tables: reported_clips and reported_messages. The app no longer lets
 * people report montages, so reported_montages is left alone.
 *
 * TAKING A CLIP DOWN sets clips.moderation_state to 'blocked', the same switch
 * the automatic check uses. Row-level security and every server read path
 * already honor it, so the clip disappears for everyone but its owner, and a
 * trigger asks for any montage that used it to be rebuilt. The files stay in
 * S3, which is what makes it possible to put the clip back.
 *
 * TAKING A MESSAGE DOWN does what unsend_message does in the app. The original
 * can't be restored, but the report keeps its own copy of what was said.
 *
 * KEEPING something needs somewhere to record the decision. That is the
 * resolved_at and resolution columns from
 * mylyfeserver/src/sql/add_report_resolution.sql. Until that has run, reports
 * still load and take-downs still work, but "keep" answers needs_migration.
 */

/** Marks clips taken down here, so only those can be put back from here. */
export const MANUAL_REASON = "MANUAL_REPORT";

const LIMIT = 500;
const PERSON = "id, username, name, profile_pic_url";
const TARGET = {
  clip: { table: "reported_clips", column: "clip_id" },
  message: { table: "reported_messages", column: "message_id" },
};

/** An error whose message is safe to show in the admin page. */
export class ReportError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

function unwrap({ data, error }, what) {
  if (error) throw new Error(`${what}: ${error.message}`);
  return data;
}

const unique = (values) => [...new Set(values.filter(Boolean))];

/** Rows by id, in chunks, because the ids travel in the request URL. */
async function byId(table, columns, ids) {
  const rows = new Map();
  for (let i = 0; i < ids.length; i += 100) {
    const chunk = unwrap(
      await supabaseAdmin.from(table).select(columns).in("id", ids.slice(i, i + 100)),
      table,
    );
    for (const row of chunk) rows.set(row.id, row);
  }
  return rows;
}

const recent = (table) =>
  supabaseAdmin.from(table).select("*").order("created_at", { ascending: false }).limit(LIMIT);

export async function listCases() {
  const [clipRes, messageRes] = await Promise.all([
    recent("reported_clips"),
    recent("reported_messages"),
  ]);
  const clipReports = unwrap(clipRes, "reported_clips");
  const messageReports = unwrap(messageRes, "reported_messages");
  const all = [...clipReports, ...messageReports];

  const [people, clips, messages] = await Promise.all([
    byId("profiles", PERSON, unique(all.flatMap((r) => [r.reporter_id, r.reported_user_id]))),
    byId(
      "clips",
      "id, clip_url, thumbnail_url, clip_date, description, content_flags, moderation_state, moderation_reason",
      unique([...clipReports.map((r) => r.clip_id), ...messageReports.map((r) => r.message_clip_id)]),
    ),
    byId("messages", "id, kind, unsent_at", unique(messageReports.map((r) => r.message_id))),
  ]);

  return buildCases({ clipReports, messageReports, people, clips, messages });
}

/** PostgREST and Postgres codes for "that column isn't there". */
const isMissingColumn = (error) => error?.code === "PGRST204" || error?.code === "42703";

/** Writes the decision on every report about one thing. False if there is nowhere to write it. */
async function resolve(type, id, resolution) {
  const { table, column } = TARGET[type];
  const { error } = await supabaseAdmin
    .from(table)
    .update({ resolution, resolved_at: resolution ? new Date().toISOString() : null })
    .eq(column, id);
  if (isMissingColumn(error)) return false;
  if (error) throw new Error(`${table}: ${error.message}`);
  return true;
}

/** Only things someone reported can be acted on from here. */
async function assertReported(type, id) {
  const { table, column } = TARGET[type];
  const rows = unwrap(
    await supabaseAdmin.from(table).select("id").eq(column, id).limit(1),
    table,
  );
  if (!rows.length) throw new ReportError("There is no report about that.", 404);
}

async function removeClip(id) {
  unwrap(
    await supabaseAdmin
      .from("clips")
      .update({ moderation_state: "blocked", moderation_reason: MANUAL_REASON })
      .eq("id", id)
      .eq("moderation_state", "ok"),
    "clips",
  );
}

async function restoreClip(id) {
  const rows = unwrap(
    await supabaseAdmin
      .from("clips")
      .update({ moderation_state: "ok", moderation_reason: null })
      .eq("id", id)
      .eq("moderation_state", "blocked")
      .eq("moderation_reason", MANUAL_REASON)
      .select("id"),
    "clips",
  );
  if (!rows.length) throw new ReportError("That clip was not taken down from here.", 409);
}

/** The same change unsend_message makes, which checks for the sender and so can't be called here. */
async function removeMessage(id) {
  const rows = unwrap(
    await supabaseAdmin
      .from("messages")
      .update({ body: null, clip_id: null, reactions: {}, unsent_at: new Date().toISOString() })
      .eq("id", id)
      .is("unsent_at", null)
      .not("kind", "in", "(nudge,system)")
      .select("id, conversation_id"),
    "messages",
  );
  if (!rows.length) {
    const message = (await byId("messages", "id, kind, unsent_at", [id])).get(id);
    if (message && !message.unsent_at) {
      throw new ReportError("The app can't unsend nudge notes, so this can't be taken down.", 409);
    }
    return;
  }
  unwrap(
    await supabaseAdmin
      .from("conversations")
      .update({ last_kind: "unsent", last_preview: null })
      .eq("id", rows[0].conversation_id)
      .eq("last_message_id", id),
    "conversations",
  );
}

export async function act({ type, id, action }) {
  await assertReported(type, id);

  if (action === "keep") {
    if (!(await resolve(type, id, "kept"))) throw new ReportError("needs_migration", 409);
    return;
  }
  if (action === "remove") {
    await (type === "clip" ? removeClip(id) : removeMessage(id));
    await resolve(type, id, "removed");
    return;
  }
  // reopen: undo a keep, or put a clip back up.
  if (type === "clip") {
    const clip = (await byId("clips", "id, moderation_state", [id])).get(id);
    if (clip?.moderation_state === "blocked") await restoreClip(id);
  }
  await resolve(type, id, null);
}
