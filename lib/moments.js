/**
 * The team's own footage, packed 4 by 4 into one looping video and one still
 * of its first frame. Every card on the site draws its cell from that single
 * video, because phones refuse to play this many videos at once.
 *
 * This is our footage only. Clips people sent for the wall were agreed to for
 * the homepage and nowhere else (lib/consent.js), so they are loaded live
 * from the API there and never copied into this sheet.
 */
export const SHEET_VIDEO = "/moments/moments.mp4";
/** The same thing at 15 frames a second and three quarters the size. */
export const SHEET_VIDEO_SMALL = "/moments/moments-small.mp4";
export const SHEET_STILL = "/moments/moments.jpg";
export const SHEET_COLS = 4;
export const SHEET_ROWS = 4;
export const CELL_W = 320;
export const CELL_H = 480;

export const M = {
  walk: 0,
  hug: 1,
  dinner: 2,
  plane: 3,
  kayak: 4,
  run: 5,
  toast: 6,
  crowd: 7,
  bikes: 8,
  concert: 9,
  pool: 10,
  beach: 11,
  food: 12,
  flowers: 13,
  leaf: 14,
  car: 15,
};

const at = (cell) => [cell % SHEET_COLS, Math.floor(cell / SHEET_COLS)];

/** Paints one cell on a 2:3 box. */
export function cellStyle(cell) {
  const [c, r] = at(cell);
  return {
    backgroundImage: `url(${SHEET_STILL})`,
    backgroundSize: "400% 400%",
    backgroundPosition: `${(c / 3) * 100}% ${(r / 3) * 100}%`,
  };
}

/** Paints a square cut out of the still: across, down and width in pixels. */
export function cutStyle([x, y, size]) {
  const w = CELL_W * SHEET_COLS;
  const h = CELL_H * SHEET_ROWS;
  return {
    backgroundImage: `url(${SHEET_STILL})`,
    backgroundSize: `${(w / size) * 100}% ${(h / size) * 100}%`,
    backgroundPosition: `${(x / (w - size)) * 100}% ${(y / (h - size)) * 100}%`,
  };
}
