/**
 * The App Store rating shown on the site, read from Apple's public lookup
 * once a day. Returns null when Apple doesn't answer, and the page then
 * leaves the rating out instead of showing an old one.
 */
const LOOKUP = "https://itunes.apple.com/lookup?id=6758522939&country=us";

export async function fetchAppRating() {
  try {
    const res = await fetch(LOOKUP, {
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const app = (await res.json()).results?.[0];
    const stars = Number(app?.averageUserRating);
    const count = Number(app?.userRatingCount);
    if (!(stars > 0) || !(count > 0)) return null;
    return { stars: stars.toFixed(1), count: count.toLocaleString("en-US") };
  } catch (error) {
    console.error("[app store] rating lookup failed:", error?.message);
    return null;
  }
}
