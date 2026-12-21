/**
 * Turns report rows into cases, one per reported clip or message, so three
 * people reporting one clip is one decision. Pure, no I/O.
 *
 * A case's `state`:
 *   open     somebody needs to look at it
 *   kept     looked at and left up
 *   removed  taken down, by an admin or by the automatic check
 *   gone     the owner deleted it, so there is nothing left to decide
 */
export function buildCases({ clipReports, messageReports, people, clips, messages }) {
  const person = (id) => {
    const p = people.get(id);
    return p ? { id: p.id, username: p.username, name: p.name, photo: p.profile_pic_url } : null;
  };

  const perPerson = new Map();
  for (const r of [...clipReports, ...messageReports]) {
    perPerson.set(r.reported_user_id, (perPerson.get(r.reported_user_id) ?? 0) + 1);
  }

  const group = (rows, keyOf) => {
    const groups = new Map();
    for (const row of rows) {
      const key = keyOf(row);
      groups.set(key, [...(groups.get(key) ?? []), row]);
    }
    return [...groups.entries()];
  };

  const base = (type, id, rows) => ({
    key: `${type}:${id}`,
    type,
    id,
    latest: rows.map((r) => r.created_at).sort().at(-1),
    owner: person(rows[0].reported_user_id),
    ownerReports: perPerson.get(rows[0].reported_user_id),
    reports: rows.map((r) => ({
      id: r.id,
      reason: r.reason,
      at: r.created_at,
      by: person(r.reporter_id),
    })),
  });

  const media = (clip) =>
    clip?.clip_url && { video: clip.clip_url, poster: clip.thumbnail_url, filmedAt: clip.clip_date };

  // A report filed after a "keep" has no resolution, which reopens the case.
  const kept = (rows) => rows.every((r) => r.resolution === "kept");

  const clipCases = group(clipReports, (r) => r.clip_id).map(([id, rows]) => {
    const clip = clips.get(id);
    const blocked = clip?.moderation_state === "blocked";
    return {
      ...base("clip", id, rows),
      state: !clip ? "gone" : blocked ? "removed" : kept(rows) ? "kept" : "open",
      canRemove: Boolean(clip) && !blocked,
      canReopen: blocked ? clip.moderation_reason === "MANUAL_REPORT" : kept(rows),
      clip: media(clip) || null,
      description: clip?.description ?? null,
      flags: clip?.content_flags ?? [],
    };
  });

  const messageCases = group(messageReports, (r) => r.message_id ?? r.id).map(([id, rows]) => {
    const message = messages.get(rows[0].message_id);
    const gone = !message || Boolean(message.unsent_at);
    const removed = rows.some((r) => r.resolution === "removed");
    return {
      ...base("message", id, rows),
      state: gone ? (removed ? "removed" : "gone") : kept(rows) ? "kept" : "open",
      canRemove: !gone && message.kind !== "nudge",
      canReopen: !gone && kept(rows),
      clip: media(clips.get(rows[0].message_clip_id)) || null,
      message: {
        kind: rows[0].message_kind,
        body: rows[0].message_body,
        photo: rows[0].message_photo_url,
      },
      flags: [],
    };
  });

  return [...clipCases, ...messageCases].sort((a, b) => (b.latest ?? "").localeCompare(a.latest ?? ""));
}
