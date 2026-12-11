import "server-only";
import { supabaseAdmin } from "../supabaseAdmin.js";

/**
 * Reads the dashboard's numbers from Postgres. I/O only.
 *
 * Each section is one SQL function, admin_analytics_<section>, defined in
 * mylyfeserver/src/sql/analytics_v2_03_dashboard.sql. The database does the
 * counting and sends back one small JSON payload, so nothing here pages through
 * rows. The functions are SECURITY DEFINER and only the service role can call
 * them. The admin page asks for all nine sections in parallel, one request
 * each, so each one draws as soon as it lands.
 *
 * PRIVACY: the payloads are aggregates only. No ids, names or text.
 */

export const SECTIONS = [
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

/**
 * One section for one range.
 *
 * @param {string} section one of SECTIONS
 * @param {{ from: string, to: string, tz: string, population: string, includeDevs: boolean }} params
 */
export async function loadSection(section, { from, to, tz, population, includeDevs }) {
  if (!SECTIONS.includes(section)) throw new Error(`unknown section ${section}`);
  const { data, error } = await supabaseAdmin.rpc(`admin_analytics_${section}`, {
    p_from: from,
    p_to: to,
    p_tz: tz,
    p_population: population,
    p_include_devs: includeDevs,
  });
  if (error) throw new Error(`${section}: ${error.message}`);
  return data;
}

