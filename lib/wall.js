/**
 * Server-side fetch of the approved video wall.
 *
 * Deliberately swallows every failure and returns an empty list. The collage is
 * decoration; the marketing homepage is the product. If App Runner is down, or
 * slow, or the env var is unset in a preview deploy, the page must still render
 * a perfectly good hero — it just renders it without cards.
 */

const API_BASE = (process.env.NEXT_PUBLIC_MYLYFE_API_BASE || "").replace(/\/$/, "");

/** Cache tag for the wall fetch, so moderating a video can bust it on demand. */
export const WALL_VIDEOS_TAG = "wall-videos";

export async function fetchWallVideos(limit = 32) {
  if (!API_BASE) return [];

  try {
    const res = await fetch(`${API_BASE}/api/waitlist/videos?limit=${limit}`, {
      // Matches `export const revalidate = 300` on the homepage and the
      // 5-minute shuffle bucket the API uses, so the order is stable for
      // exactly as long as the page that renders it is.
      //
      // The tag is what lets an approval take effect immediately. Without it,
      // revalidatePath('/') rebuilds the page but this fetch happily returns
      // its own cached copy, so the two 5-minute windows compound and a newly
      // approved video can take ten minutes to appear. See app/api/revalidate.
      next: { revalidate: 300, tags: [WALL_VIDEOS_TAG] },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.videos) ? data.videos : [];
  } catch (error) {
    console.error("[wall] video fetch failed:", error.message);
    return [];
  }
}

/**
 * The brightest, clearest clips on the wall, by the folder each one lives in.
 * This only puts them first. A clip still has to come back from the API to be
 * shown, so taking one down there takes it off the site.
 */
const FAVORITES = [
  "d936eeff-51fa-4f77-88a0-37693899819b",
  "28b20cc9-1720-4491-8a13-f22e5cf1e965",
  "6fbb1aa5-b7ff-41f3-b7ca-05fc9b1c6a36",
  "c99b2b27-1f99-4e71-8972-b3bc5967b4f9",
  "048ec885-c9de-473d-9ba6-935edd37ffb1",
  "dcf3d97b-d98b-4904-be58-6ffc7fa149ab",
  "693157c8-1f3d-406f-bdd2-d756e99e67a4",
  "d78ae145-de83-4600-9450-3520f4af5fcd",
  "fa07e00b-1056-4be3-a8a6-4c24651221f6",
  "05707b4a-689f-4fe6-8f3f-cc0b94654930",
  "e84b7145-89ec-4dbe-b53a-09287661284e",
  "e0c6591e-5b63-43b0-993c-bbf2bad1b71f",
  "257d6635-ba16-4aa2-aa2f-24cd470f9abc",
  "4d19a7d4-54e3-4fe6-aaaa-4854b175c0da",
  "302b0358-862a-4816-a7cd-edeb8da95e14",
  "1fca4cec-8357-411d-a0b2-ce197d0adb98",
  "d6cc8a79-191d-4d9e-a2d8-effe6d72691c",
  "0f523674-3c6b-4a41-88f0-924b6106da48",
  "a6737ae2-3b31-46a2-b384-762222916134",
  "ea231e56-103d-4de0-a1f4-3c74239fba1c",
  "0a6c4f4b-d5ea-4583-8021-2a51fd9d6c0e",
  "89ea0fa0-2465-4a38-bc51-c47de03e8b27",
  "873c8226-dfcb-4d0b-8f71-25484c21ba1c",
  "ffd7e97e-5a74-4622-ae90-45256ef0e6bc",
  "b087c742-18ac-43e8-81c1-df33b659c2b6",
];

/** Up to `count` clips for the homepage, favorites first. */
export function pickWallClips(videos, count = 24) {
  const rank = (video) => {
    const at = FAVORITES.findIndex((id) => video.videoUrl?.includes(id));
    return at < 0 ? FAVORITES.length : at;
  };
  return [...videos].sort((a, b) => rank(a) - rank(b)).slice(0, count);
}
