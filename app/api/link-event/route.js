import { headers } from "next/headers";
import {
  capturePersonless,
  inAppBrowser,
  isCrawler,
  platformFamily,
} from "@/lib/linkAnalytics";

/**
 * Taps on the circle invite page, sent with navigator.sendBeacon. The body is
 * only `{ action }`. See lib/linkAnalytics.js for what is and isn't recorded.
 */

export const runtime = "nodejs";

const ACTIONS = new Set(["join_tapped", "get_app_tapped"]);

export async function POST(req) {
  let action = null;
  try {
    ({ action } = JSON.parse(await req.text()));
  } catch {
    // Fall through to the 400.
  }
  if (!ACTIONS.has(action)) return new Response(null, { status: 400 });

  const ua = (await headers()).get("user-agent") ?? "";
  if (!isCrawler(ua)) {
    await capturePersonless(`invite_link_${action}`, {
      platform: platformFamily(ua),
      in_app_browser: inAppBrowser(ua),
    });
  }
  return new Response(null, { status: 204 });
}
