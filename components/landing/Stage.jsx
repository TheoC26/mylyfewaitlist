"use client";

import { useEffect, useRef } from "react";
import {
  CELL_W,
  SHEET_COLS,
  SHEET_ROWS,
  SHEET_VIDEO,
  SHEET_VIDEO_SMALL,
  cellStyle,
} from "@/lib/moments";
import { clamp, lerp, smooth, span } from "@/lib/useFrame";

/**
 * Sixteen moments that travel down the page with the reader.
 *
 * They start scattered round the phone in the hero, tumble past the story,
 * land on days of a calendar, then lift off and gather into the montage. It's
 * the product in one move: loose clips, a month, a film.
 *
 * The sections own the layout. Each leaves empty boxes marked
 * data-slot="hero-0", "day-0" or "reel" where a card should be, and this
 * measures them and moves the cards between. So the same code runs at any
 * screen size, and moving a card means moving a box in CSS.
 *
 * Cards sit in page coordinates. While one is resting it scrolls natively,
 * with nothing to lag behind the finger.
 *
 * What moves them depends on the screen. On a computer a frame loop does, and
 * eases after the wheel. An iPhone scrolls at 120 frames a second but runs
 * page scripts at 60, so a script there is always a step behind the scroll and
 * the cards shake. On touch screens the same path is handed over up front, as
 * an animation tied to the scroll position, and the browser moves the cards
 * itself. Browsers too old for that get the loop.
 */

/** How each card falls: which side it swings to, its turns, how it times it. */
const FALL = Array.from({ length: 16 }, (_, i) => ({
  side: i % 2 ? 1 : -1,
  turns: [0, 1, 0, -1][i % 4],
  curve: 0.95 + ((i * 7) % 16) / 26,
  late: ((i * 5) % 16) / 16,
}));

/** The page shows these widths of card; the canvas never needs more pixels. */
const SHARP = 2;

/**
 * How often the clips move on, a second. The video has 30 frames. A phone gets
 * half, since its cards are small and reading a video frame is slow there.
 */
const CLIP_FPS = 30;
const CLIP_FPS_TOUCH = 15;

/** Steps in the path from hero to day, and from day to montage. */
const FALL_STEPS = 48;
const LIFT_STEPS = 24;

/** Where card `i` is when it's `p` of the way to its day and `q` to the film. */
function pose({ hero, day, reel }, i, p, q, W, clear) {
  const fall = FALL[i];
  const go = smooth(q);

  // Down the page on its own curve, so the sixteen spread out instead of
  // falling as a sheet. On a wide page they go down the open side, past the
  // end of the words. A narrow one has no open side, so they go down the
  // middle, behind the words. See .veil in globals.css.
  const e = Math.pow(p, fall.curve);
  const open = W - clear;
  const by =
    W >= 1024
      ? clear + open * (0.3 + fall.late * 0.58)
      : W * (0.24 + fall.late * 0.54);
  const pull = 2 * by - (hero.x + day.x) / 2;
  const t = smooth(p);
  let x = (1 - t) ** 2 * hero.x + 2 * (1 - t) * t * pull + t * t * day.x;
  let y = lerp(hero.y, day.y, e);
  let w = lerp(hero.w, day.w, smooth(clamp(p * 1.25 - 0.1)));
  let rot = lerp(hero.rot, 0, t) + fall.turns * 360 * t;

  // Landing: a small press into the day.
  if (p > 0.9 && p < 1) w *= 1 + Math.sin(((p - 0.9) / 0.1) * Math.PI) * 0.12;

  x = lerp(x, reel.x, go);
  y = lerp(y, reel.y, go);
  w = lerp(w, reel.w, go * go);
  rot += Math.sin(go * Math.PI) * 26 * fall.side;

  const scale = w / hero.w;
  return {
    y,
    w,
    scale,
    transform: `translate3d(${(x - hero.w / 2).toFixed(2)}px, ${(y - hero.w * 0.75).toFixed(2)}px, 0) rotate(${rot.toFixed(3)}deg) scale(${scale.toFixed(4)})`,
    opacity: 1 - span(q, 0.9, 1),
  };
}

export default function Stage({ children }) {
  const stage = useRef(null);
  const video = useRef(null);
  const cards = useRef([]);
  const canvases = useRef([]);

  useEffect(() => {
    const root = stage.current;
    const sheet = video.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const touch = window.matchMedia("(pointer: coarse)");
    // Safari converts a whole video frame every time something draws from the
    // video. So each frame is drawn once, here, and the cards copy from this.
    const copy = document.createElement("canvas");
    let W = 0;
    let vh = 0;
    let top = 0;
    let reelTop = 0;
    let clear = 0;
    let slots = [];
    let glides = [];
    let page = 0;
    let sheetShot = -1;
    let raf = 0;
    let last = 0;
    let started = 0;

    const inStage = (el) => {
      let x = 0;
      let y = 0;
      let node = el;
      while (node && node !== root) {
        x += node.offsetLeft;
        y += node.offsetTop;
        node = node.offsetParent;
      }
      return {
        x: x + el.offsetWidth / 2,
        y: y + el.offsetHeight / 2,
        w: el.offsetWidth,
        h: el.offsetHeight,
      };
    };

    const measure = () => {
      if (!root.isConnected) return;
      W = root.clientWidth;
      page = document.documentElement.scrollHeight;
      top = root.getBoundingClientRect().top + window.scrollY;

      // The montage is pinned while it plays, so its own offset moves. Its
      // section's doesn't.
      const reel = root.querySelector('[data-slot="reel"]');
      const section = reel.closest("section");
      // The screen's height, from something in CSS that is exactly that tall.
      // On a phone innerHeight changes as the address bar comes and goes, and
      // the cards would jump with it.
      vh = reel.parentElement.offsetHeight;
      reelTop = section.offsetTop;
      const frame = {
        x: W / 2,
        y: reelTop + reel.offsetTop + reel.offsetHeight / 2,
        w: reel.offsetWidth * 0.62,
      };
      const story = root.querySelector("[data-story]");
      const words = inStage(story);
      // Where the words end. Past it is open page, on a wide enough screen.
      clear = words.x + words.w / 2;

      slots = FALL.map((_, i) => {
        const hero = root.querySelector(`[data-slot="hero-${i}"]`);
        const day = root.querySelector(`[data-slot="day-${i}"]`);
        return {
          hero: { ...inStage(hero), rot: Number(hero.dataset.rot) },
          front: hero.dataset.front === "true",
          day: inStage(day),
          reel: frame,
          p: slots[i]?.p ?? null,
          q: slots[i]?.q ?? 0,
          // Out of the hero: from the first scroll until its day is on screen.
          from: vh * (0.04 + FALL[i].late * 0.3),
          to: inStage(day).y - vh * 0.66,
          // Into the montage: as the calendar leaves and the frame arrives.
          lift: reelTop - vh * (0.62 - FALL[i].late * 0.2),
          gone: reelTop - vh * 0.04,
        };
      });

      const dpr = Math.min(SHARP, window.devicePixelRatio || 1);
      const sharpest = Math.max(...slots.map((slot) => slot.hero.w)) * dpr;
      const cell = Math.min(CELL_W, Math.round(sharpest));
      if (copy.width !== cell * SHEET_COLS) {
        copy.width = cell * SHEET_COLS;
        copy.height = cell * 1.5 * SHEET_ROWS;
        sheetShot = -1;
      }

      slots.forEach((slot, i) => {
        const card = cards.current[i];
        card.style.width = `${slot.hero.w}px`;
        card.style.height = `${slot.hero.w * 1.5}px`;
        const canvas = canvases.current[i];
        const w = Math.min(CELL_W, Math.round(slot.hero.w * dpr));
        if (canvas.width !== w) {
          canvas.width = w;
          canvas.height = Math.round(w * 1.5);
        }
      });
      glide();
    };

    // Hands each card's whole path to the browser, keyed to how far down the
    // page the reader is.
    const glide = () => {
      const old = glides;
      glides = [];
      if (touch.matches && !reduce.matches && "ScrollTimeline" in window) {
        const timeline = new ScrollTimeline({
          source: document.documentElement,
          axis: "block",
        });
        const length = page - window.innerHeight;
        glides = slots.map((slot, i) => {
          const { from, to, lift, gone } = slot;
          const stops = [-top, length - top];
          for (let k = 0; k <= FALL_STEPS; k++)
            stops.push(lerp(from, to, k / FALL_STEPS));
          for (let k = 0; k <= LIFT_STEPS; k++)
            stops.push(lerp(lift, gone, k / LIFT_STEPS));
          const path = stops
            .sort((a, b) => a - b)
            .map((s) => {
              const { transform, opacity } = pose(slot, i, span(s, from, to), span(s, lift, gone), W, clear);
              return { offset: clamp((s + top) / length), transform, opacity };
            });
          return cards.current[i].animate(path, { timeline, fill: "both" });
        });
      }
      old.forEach((animation) => animation.cancel());
    };

    const frame = (now) => {
      // Leaving the page empties refs a moment before this is told to stop.
      if (!root.isConnected) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      started ||= now;
      const s = window.scrollY - top;
      const still = reduce.matches;
      const follow = 1 - Math.exp(-dt * 11);
      const playing = sheet.readyState >= 2 && !still;

      const gliding = glides.length > 0;
      const shot = Math.floor(
        sheet.currentTime * (touch.matches ? CLIP_FPS_TOUCH : CLIP_FPS),
      );
      const fresh = playing && shot !== sheetShot && s < reelTop;
      if (fresh) {
        copy.getContext("2d").drawImage(sheet, 0, 0, copy.width, copy.height);
        sheetShot = shot;
      }
      const cellW = copy.width / SHEET_COLS;
      const cellH = copy.height / SHEET_ROWS;

      slots.forEach((slot, i) => {
        const { hero, from, to, lift, gone } = slot;
        const wantP = still ? 0 : span(s, from, to);
        const wantQ = still ? 0 : span(s, lift, gone);
        const jump = gliding || slot.p === null;
        slot.p = jump ? wantP : lerp(slot.p, wantP, follow);
        slot.q = jump ? wantQ : lerp(slot.q, wantQ, follow);

        const card = cards.current[i];
        const canvas = canvases.current[i];
        const at = pose(slot, i, slot.p, slot.q, W, clear);
        if (!gliding) {
          card.style.transform = at.transform;
          card.style.opacity = at.opacity;
        }
        const radius = gliding
          ? Math.min(16, hero.w * 0.13)
          : Math.min(16, at.w * 0.13) / at.scale;
        canvas.style.borderRadius = `${radius.toFixed(1)}px`;
        card.style.zIndex = slot.front && slot.p < 0.12 ? 20 : 5;

        // At rest in the hero they breathe a little, and on first load they're
        // dealt up onto the page one after another. Both go by the clock, so
        // they move the picture inside the card and leave its path alone.
        const idle = still ? 0 : 1 - clamp(slot.p * 12);
        const deal = still
          ? 1
          : 1 - Math.pow(1 - clamp((now - started - i * 45) / 900), 4);
        const settled = idle === 0 && deal === 1;
        if (!settled || !slot.settled) {
          const up = Math.sin(now / 1500 + i * 1.7) * 5 * idle + (1 - deal) * 180;
          const lean = Math.sin(now / 1900 + i * 2.3) * 1.4 * idle + (1 - deal) * 24 * FALL[i].side;
          // The card is tilted, so straight up has to be worked out.
          const tilt = (hero.rot * Math.PI) / 180;
          canvas.style.transform = settled
            ? "none"
            : `translate3d(${(up * Math.sin(tilt)).toFixed(2)}px, ${(up * Math.cos(tilt)).toFixed(2)}px, 0) rotate(${lean.toFixed(3)}deg)`;
          canvas.style.opacity = Math.min(1, deal * 2);
        }
        slot.settled = settled;

        const seen = at.y - s > -at.w && at.y - s < vh * 1.15 + at.w && slot.q < 0.99;
        if (fresh && seen) {
          const sx = (i % SHEET_COLS) * cellW;
          const sy = Math.floor(i / SHEET_COLS) * cellH;
          canvas
            .getContext("2d")
            .drawImage(copy, sx, sy, cellW, cellH, 0, 0, canvas.width, canvas.height);
        }
      });

      raf = still ? 0 : requestAnimationFrame(frame);
    };

    const start = () => {
      if (raf) return;
      last = 0;
      raf = requestAnimationFrame(frame);
      if (!reduce.matches) sheet.play().catch(() => {});
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      sheet.pause();
    };
    const relayout = () => {
      measure();
      if (reduce.matches) start();
    };
    // The address bar sliding away is a resize too, right as the first scroll
    // starts, and nothing here has changed size.
    const resized = () => {
      if (!touch.matches || root.clientWidth !== W) relayout();
    };

    measure();
    const near = new IntersectionObserver(([entry]) =>
      entry.isIntersecting ? start() : stop(),
    );
    near.observe(root);
    // Fonts and images shift things after the first measure.
    const size = new ResizeObserver(relayout);
    size.observe(root);
    // The glides are timed as a share of the whole page, so they need to know
    // when anything below makes it longer.
    const length = new ResizeObserver(() => {
      if (glides.length && document.documentElement.scrollHeight !== page) measure();
    });
    length.observe(document.body);
    window.addEventListener("resize", resized);
    const wake = () => {
      if (raf && document.visibilityState === "visible")
        sheet.play().catch(() => {});
    };
    document.addEventListener("visibilitychange", wake);
    // Low Power Mode only allows video after a touch.
    window.addEventListener("touchend", wake, { passive: true });

    return () => {
      stop();
      near.disconnect();
      size.disconnect();
      length.disconnect();
      glides.forEach((animation) => animation.cancel());
      window.removeEventListener("resize", resized);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("touchend", wake);
    };
  }, []);

  return (
    <div ref={stage} className="stage relative">
      {children}
      <video
        ref={video}
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
        tabIndex={-1}
        className="pointer-events-none fixed left-0 top-0 h-px w-px opacity-0"
      >
        <source
          src={SHEET_VIDEO_SMALL}
          type="video/mp4"
          media="(pointer: coarse) and (max-width: 1023px)"
        />
        <source src={SHEET_VIDEO} type="video/mp4" />
      </video>
      {FALL.map((_, i) => (
        <div
          key={i}
          ref={(el) => {
            cards.current[i] = el;
          }}
          aria-hidden="true"
          className="moment"
        >
          <canvas
            ref={(el) => {
              canvases.current[i] = el;
            }}
            className="moment-face"
            style={cellStyle(i)}
          />
        </div>
      ))}
    </div>
  );
}
