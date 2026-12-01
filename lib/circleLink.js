import "server-only";
import { cache } from "react";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

/**
 * Circle invite links: https://mylyfeapp.com/c/<code>.
 *
 * The page reads circle_link_preview() (mylyfeserver/src/sql/circle_links.sql)
 * through the service-role client the site already has. The function is
 * written for the public anon key, so it only returns what the page shows:
 * the circle's name, color and photo, members' first names and photos, and
 * who shared the link.
 */

const CODE = /^[A-Za-z0-9]{6,32}$/;

/**
 * { status: "closed" } for a reset or unknown link, the preview for a live
 * one, or null when the lookup itself failed. Cached per request, so the page
 * and its metadata share one call.
 */
export const loadCircleLink = cache(async (code) => {
  if (!CODE.test(code ?? "")) return { status: "closed" };
  if (!supabaseAdmin) {
    console.error("[circle link] Supabase isn't configured");
    return null;
  }
  const { data, error } = await supabaseAdmin.rpc("circle_link_preview", {
    p_code: code,
  });
  if (error || !data) {
    console.error("[circle link] preview failed:", error?.message);
    return null;
  }
  if (data.status === "closed") return data;
  return {
    ...data,
    circle: {
      ...data.circle,
      member_count: Number(data.circle.member_count ?? 0),
      members: data.circle.members ?? [],
    },
  };
});

// The app's circle colors (mylyfeapp components/circles/palette.ts), trimmed
// to what the page draws.
const NAMED = {
  charcoal: "#264653",
  verdigris: "#2A9D8F",
  jasmine: "#E9C46A",
  sandy: "#F4A261",
  peach: "#E76F51",
};
const HEX = /^#[0-9A-Fa-f]{6}$/;

export function circleHex(color) {
  if (HEX.test(color ?? "")) return color.toUpperCase();
  return NAMED[color] ?? "#4D88A0";
}

function channels(hex) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

function mix(a, b, amount) {
  const x = channels(a);
  const y = channels(b);
  return `#${x
    .map((v, i) =>
      Math.round(v + (y[i] - v) * amount)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

function luminance(hex) {
  const [r, g, b] = channels(hex).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The pale wash behind a circle's faces. */
export const washHex = (color) => mix(circleHex(color), "#ffffff", 0.87);

/** Text on the circle's color: white while it reads, else a dark shade. */
export function inkHex(color) {
  const hex = circleHex(color);
  return 1.05 / (luminance(hex) + 0.05) >= 2.4
    ? "#ffffff"
    : mix(hex, "#000000", 0.72);
}

export function initials(name) {
  return (name ?? "").trim().charAt(0).toUpperCase() || "?";
}

/** "Ann", "Ann and Ben", "Ann, Ben, and 3 others". */
export function namesLine(people, total) {
  const names = people
    .map((p) => p.name)
    .filter(Boolean)
    .slice(0, 2);
  const rest = total - names.length;
  if (names.length === 0)
    return `${total} ${total === 1 ? "person" : "people"}`;
  if (rest <= 0)
    return names.length === 1 ? names[0] : `${names[0]} and ${names[1]}`;
  return `${names.join(", ")}, and ${rest} ${rest === 1 ? "other" : "others"}`;
}
