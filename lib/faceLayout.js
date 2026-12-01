/**
 * Where members' faces sit inside a circle with no photo of its own: one big
 * face and smaller ones packed around it, with thin even gaps. A copy of the
 * app's components/circles/faceLayout.ts, so the page and the preview image
 * draw a circle the way the app does. Change both together.
 *
 * Each slot is a face's center and diameter as fractions of the circle's
 * diameter.
 */
const LAYOUTS = [
  [],
  [{ x: 0.5, y: 0.5, d: 0.719 }],
  [
    { x: 0.396, y: 0.396, d: 0.541 },
    { x: 0.718, y: 0.718, d: 0.312 },
  ],
  [
    { x: 0.355, y: 0.392, d: 0.486 },
    { x: 0.751, y: 0.289, d: 0.274 },
    { x: 0.662, y: 0.693, d: 0.316 },
  ],
  [
    { x: 0.35, y: 0.367, d: 0.456 },
    { x: 0.737, y: 0.279, d: 0.281 },
    { x: 0.681, y: 0.625, d: 0.325 },
    { x: 0.378, y: 0.742, d: 0.239 },
  ],
  [
    { x: 0.393, y: 0.375, d: 0.428 },
    { x: 0.758, y: 0.29, d: 0.264 },
    { x: 0.704, y: 0.619, d: 0.306 },
    { x: 0.416, y: 0.729, d: 0.224 },
    { x: 0.18, y: 0.606, d: 0.141 },
  ],
  [
    { x: 0.362, y: 0.436, d: 0.443 },
    { x: 0.709, y: 0.283, d: 0.242 },
    { x: 0.725, y: 0.616, d: 0.31 },
    { x: 0.445, y: 0.798, d: 0.242 },
    { x: 0.208, y: 0.738, d: 0.176 },
    { x: 0.543, y: 0.146, d: 0.131 },
  ],
];

const MAX_FACES = LAYOUTS.length - 1;

/** Behind the initials of someone without a photo. */
export const NO_PHOTO_FILL = "#A3AAB8";

/**
 * The faces to draw, biggest slot first, each with its box in pixels for a
 * circle `size` across. People with a photo go ahead of those without,
 * otherwise in the order the preview lists them (the sharer first).
 */
export function placeFaces(members, size) {
  const cap = size >= 70 ? MAX_FACES : size >= 44 ? 4 : 3;
  const people = members
    .map((m, i) => ({ m, i }))
    .sort(
      (a, b) =>
        Number(!a.m.profile_pic_url) - Number(!b.m.profile_pic_url) ||
        a.i - b.i,
    )
    .slice(0, cap)
    .map(({ m }) => m);
  return LAYOUTS[people.length].map((slot, i) => {
    const d = slot.d * size;
    return {
      person: people[i],
      size: d,
      left: slot.x * size - d / 2,
      top: slot.y * size - d / 2,
    };
  });
}
