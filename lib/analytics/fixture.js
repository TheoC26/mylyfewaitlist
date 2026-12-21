import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * Canned payloads for previewing the dashboard without a database.
 *
 * ANALYTICS_FIXTURE=1 makes the analytics route answer from fixture.json
 * instead of Supabase. The file is real output of the SQL functions, run on a
 * made-up PGlite database by mylyfeserver/scripts/analyticsFixture.js, so the
 * shapes match production. Regenerate it with:
 *
 *   cd ../mylyfeserver && node scripts/analyticsFixture.js
 *
 * It holds 7, 30, 90 and 365 day ranges for each population, all in New York
 * time. Other timezones and the developer toggle get the closest match. The
 * file is read on first use, so it never lands in a client bundle.
 */

export const fixtureEnabled = () => process.env.ANALYTICS_FIXTURE === "1";

let cached = null;

async function load() {
  if (!cached) {
    cached = readFile(join(process.cwd(), "lib/analytics/fixture.json"), "utf8").then(JSON.parse);
  }
  return cached;
}

export async function loadFixtureSection(section, { days, population }) {
  const fixture = await load();
  const ranges = Object.keys(fixture.ranges).map(Number);
  const nearest = ranges.reduce((best, n) =>
    Math.abs(n - days) < Math.abs(best - days) ? n : best,
  );
  const byPopulation = fixture.ranges[nearest];
  const payloads = byPopulation[population] ?? byPopulation.all;
  return payloads[section] ?? null;
}
