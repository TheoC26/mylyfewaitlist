import "server-only";
import sharp from "sharp";

/**
 * A photo as a PNG data URI, ready for next/og to draw at `size` pixels.
 *
 * The app uploads WebP, which next/og can't read: it leaves the photo out and
 * draws the rest of the card without an error. Returns null when there's no
 * photo or it can't be loaded, so the card can draw something else.
 */
export async function cardPhoto(url, size) {
  if (!url) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const px = Math.ceil(size);
    const png = await sharp(Buffer.from(await res.arrayBuffer()))
      .rotate()
      .resize(px, px, { fit: "cover" })
      .png()
      .toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch (error) {
    console.error("[circle link] card photo failed:", error?.message);
    return null;
  }
}
