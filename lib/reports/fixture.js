import { buildCases } from "./cases.js";

/**
 * Made-up reports for ANALYTICS_FIXTURE=1, so the Reports page can be worked on
 * without real people's reports on screen. Actions change this process's
 * memory and nothing else.
 */

const person = (id, username, name) => ({ id, username, name, profile_pic_url: null });
const people = new Map(
  [
    person("p1", "sample_ana", "Sample Ana"),
    person("p2", "sample_ben", "Sample Ben"),
    person("p3", "sample_cam", "Sample Cam"),
    person("p4", "sample_dee", "Sample Dee"),
  ].map((p) => [p.id, p]),
);

const poster = (a, b) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 160"><rect width="90" height="160" fill="${a}"/><circle cx="58" cy="60" r="34" fill="${b}"/></svg>`,
  )}`;
const clip = (id, a, b, description) => ({
  id,
  clip_url: "/fixture-has-no-video.mp4",
  thumbnail_url: poster(a, b),
  clip_date: "2026-12-10T21:14:00Z",
  description,
  content_flags: [],
  moderation_state: "ok",
  moderation_reason: null,
});
const clips = new Map(
  [
    clip("c1", "#b5a4ff", "#161616", "Two people talking on a couch"),
    { ...clip("c2", "#a6f4a2", "#7a5cf5", "A crowded kitchen at night"), content_flags: ["alcohol"] },
  ].map((c) => [c.id, c]),
);
const messages = new Map([
  ["m1", { id: "m1", kind: "text", unsent_at: null }],
  ["m2", { id: "m2", kind: "nudge", unsent_at: null }],
]);

const report = (id, at, by, about, reason, rest) => ({
  id,
  created_at: at,
  reporter_id: by,
  reported_user_id: about,
  reason,
  resolution: null,
  ...rest,
});
const clipReports = [
  report("r1", "2026-12-11T02:10:00Z", "p1", "p2", "I didn't say they could film me", { clip_id: "c1" }),
  report("r2", "2026-12-10T23:40:00Z", "p3", "p2", "Private conversation", { clip_id: "c1" }),
  report("r3", "2026-12-09T04:00:00Z", "p4", "p3", "Underage drinking", { clip_id: "c2" }),
  report("r4", "2026-12-02T12:00:00Z", "p1", "p4", "Spam", { clip_id: "c-deleted" }),
];
const messageReports = [
  report("r5", "2026-12-11T01:05:00Z", "p4", "p2", "Keeps messaging after I asked them to stop", {
    message_id: "m1",
    message_kind: "text",
    message_body: "why aren't you answering me, I know you're online",
  }),
  report("r6", "2026-12-08T18:30:00Z", "p1", "p3", "Rude", {
    message_id: "m2",
    message_kind: "nudge",
    message_body: "post something, you're so boring lately",
  }),
];

export const listFixtureCases = () =>
  buildCases({ clipReports, messageReports, people, clips, messages });

export function actOnFixture({ type, id, action }) {
  const rows = (type === "clip" ? clipReports : messageReports).filter(
    (r) => (type === "clip" ? r.clip_id : r.message_id) === id,
  );
  const resolution = { keep: "kept", remove: "removed", reopen: null }[action];
  for (const row of rows) row.resolution = resolution;
  if (type === "clip" && action !== "keep" && clips.has(id)) {
    const down = action === "remove";
    Object.assign(clips.get(id), {
      moderation_state: down ? "blocked" : "ok",
      moderation_reason: down ? "MANUAL_REPORT" : null,
    });
  }
  if (type === "message" && action === "remove") {
    messages.get(id).unsent_at = new Date().toISOString();
  }
}
