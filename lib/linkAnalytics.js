import "server-only";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

/**
 * Invite link measurement for mylyfeapp.com/c/<code>, done entirely on the
 * server.
 *
 * Nothing is stored in the visitor's browser: no cookie, no local storage, no
 * PostHog script. Each view or tap becomes one personless PostHog event with
 * a throwaway id, so PostHog never builds a profile of a visitor and can't
 * connect two visits. The event carries the platform family, which in-app
 * browser it came from, and the link's status. It never carries the code, the
 * circle, the sharer, the IP address or the full user agent.
 *
 * Views are also counted on the link row (circle_links.view_count) so the
 * admin dashboard can put views next to joins.
 *
 * Env: POSTHOG_API_KEY (the same project key the app uses) and optionally
 * POSTHOG_HOST. Without a key the PostHog half is skipped and the database
 * count still runs.
 */

const HOST = process.env.POSTHOG_HOST || "https://us.i.posthog.com";

// Link previews in iMessage, WhatsApp, Instagram and the rest fetch the page
// to build the card. Those aren't people. iMessage identifies as
// facebookexternalhit and Twitterbot.
const CRAWLER =
  /bot|crawl|spider|slurp|facebookexternalhit|facebot|whatsapp|telegram|discord|slack|skype|embedly|preview|vkshare|pinterest|bitly|curl|wget|python|node-fetch|axios|go-http|headless|lighthouse/i;

export function isCrawler(ua) {
  return !ua || CRAWLER.test(ua);
}

/** Coarse platform family. Never the device model or OS version. */
export function platformFamily(ua) {
  if (/iPhone|iPod/i.test(ua)) return "iphone";
  if (/iPad/i.test(ua)) return "ipad";
  if (/Android/i.test(ua)) return "android";
  if (/Macintosh|Windows|Linux|CrOS/i.test(ua)) return "desktop";
  return "other";
}

/** Which app's built-in browser opened the link, if any. */
export function inAppBrowser(ua) {
  if (/Instagram/i.test(ua)) return "instagram";
  if (/TikTok|musical_ly|BytedanceWebview/i.test(ua)) return "tiktok";
  if (/Snapchat/i.test(ua)) return "snapchat";
  if (/FBAN|FBAV/i.test(ua)) return "facebook";
  if (/Twitter/i.test(ua)) return "x";
  if (/LinkedInApp/i.test(ua)) return "linkedin";
  return "none";
}

/** Sends one personless event. Never throws, gives up after two seconds. */
export async function capturePersonless(event, properties) {
  const key = process.env.POSTHOG_API_KEY;
  if (!key) return;
  try {
    await fetch(`${HOST}/i/v0/e/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(2000),
      body: JSON.stringify({
        api_key: key,
        event,
        distinct_id: crypto.randomUUID(),
        properties: {
          ...properties,
          source: "website",
          $process_person_profile: false,
          $geoip_disable: true,
          $ip: null,
        },
      }),
    });
  } catch (error) {
    console.error("[link analytics] capture failed:", error?.message);
  }
}

/**
 * One person opened the invite page. `status` is the link's state as the page
 * rendered it: live, full, closed or error.
 */
export async function recordLinkView({ code, status, ua }) {
  if (isCrawler(ua)) return;
  const counted =
    status === "live" || status === "full"
      ? supabaseAdmin
          ?.rpc("record_circle_link_view", { p_code: code })
          .then(({ error }) => {
            if (error) console.error("[link analytics] view count failed:", error.message);
          })
      : null;
  await Promise.all([
    counted,
    capturePersonless("invite_link_viewed", {
      status,
      platform: platformFamily(ua),
      in_app_browser: inAppBrowser(ua),
    }),
  ]);
}
