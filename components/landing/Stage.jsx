"use client";

import { useEffect, useRef } from "react";
import {
  CELL_H,
  CELL_W,
  SHEET_COLS,
  SHEET_VIDEO,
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

export default function Stage({ children }) {
  const stage = useRef(null);
  const video = useRef(null);
  const cards = useRef([]);
  const canvases = useRef([]);

  useEffect(() => {
    const root = stage.current;
    const sheet = video.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let W = 0;
    let vh = 0;
    let top = 0;
    let reelTop = 0;
    let clear = 0;
    let slots = [];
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
      vh = window.innerHeight;
      top = root.getBoundingClientRect().top + window.scrollY;

      // The montage is pinned while it plays, so its own offset moves. Its
      // section's doesn't.
      const reel = root.querySelector('[data-slot="reel"]');
      const section = reel.closest("section");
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
        };
      });

      slots.forEach((slot, i) => {
        const card = cards.current[i];
        card.style.width = `${slot.hero.w}px`;
        card.style.height = `${slot.hero.w * 1.5}px`;
        const canvas = canvases.current[i];
        const dpr = Math.min(SHARP, window.devicePixelRatio || 1);
        const w = Math.min(CELL_W, Math.round(slot.hero.w * dpr));
        if (canvas.width !== w) {
          canvas.width = w;
          canvas.height = Math.round(w * 1.5);
        }
      });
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

      slots.forEach((slot, i) => {
        const fall = FALL[i];
        const { hero, day, reel } = slot;

        // Out of the hero: from the first scroll until its day is on screen.
        const from = vh * (0.04 + fall.late * 0.3);
        const to = day.y - vh * 0.66;
        // Into the montage: as the calendar leaves and the frame arrives.
        const lift = reelTop - vh * (0.62 - fall.late * 0.2);
        const gone = reelTop - vh * 0.04;

        const wantP = still ? 0 : span(s, from, to);
        const wantQ = still ? 0 : span(s, lift, gone);
        slot.p = slot.p === null ? wantP : lerp(slot.p, wantP, follow);
        slot.q = lerp(slot.q, wantQ, follow);
        const p = slot.p;
        const q = smooth(slot.q);

        // Down the page on its own curve, so the sixteen spread out instead of
        // falling as a sheet. On a wide page they go down the open side, past
        // the end of the words. A narrow one has no open side, so they go
        // down the middle, behind the words. See .veil in globals.css.
        const e = Math.pow(p, fall.curve);
        const open = W - clear;
        const wide = W >= 1024;
        const by = wide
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

        x = lerp(x, reel.x, q);
        y = lerp(y, reel.y, q);
        w = lerp(w, reel.w, q * q);
        rot += Math.sin(q * Math.PI) * 26 * fall.side;

        // At rest in the hero they breathe a little.
        const idle = still ? 0 : 1 - clamp(p * 12);
        y += Math.sin(now / 1500 + i * 1.7) * 5 * idle;
        rot += Math.sin(now / 1900 + i * 2.3) * 1.4 * idle;

        // First load: dealt up onto the page one after another.
        const deal = still
          ? 1
          : 1 - Math.pow(1 - clamp((now - started - i * 45) / 900), 4);
        y += (1 - deal) * 180;
        rot += (1 - deal) * 24 * fall.side;

        const card = cards.current[i];
        const scale = w / hero.w;
        card.style.transform = `translate3d(${x - hero.w / 2}px, ${y - hero.w * 0.75}px, 0) rotate(${rot}deg) scale(${scale})`;
        card.style.borderRadius = `${Math.min(16, w * 0.13) / scale}px`;
        card.style.opacity = Math.min(deal * 2, 1 - span(slot.q, 0.9, 1));
        card.style.zIndex = slot.front && p < 0.12 ? 20 : 5;

        const seen = y - s > -w && y - s < vh + w && slot.q < 0.99;
        if (playing && seen) {
          const canvas = canvases.current[i];
          const sx = (i % SHEET_COLS) * CELL_W;
          const sy = Math.floor(i / SHEET_COLS) * CELL_H;
          canvas
            .getContext("2d")
            .drawImage(sheet, sx, sy, CELL_W, CELL_H, 0, 0, canvas.width, canvas.height);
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

    measure();
    const near = new IntersectionObserver(([entry]) =>
      entry.isIntersecting ? start() : stop(),
    );
    near.observe(root);
    // Fonts and images shift things after the first measure.
    const size = new ResizeObserver(relayout);
    size.observe(root);
    window.addEventListener("resize", relayout);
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
      window.removeEventListener("resize", relayout);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("touchend", wake);
    };
  }, []);

  return (
    <div ref={stage} className="stage relative">
      {children}
      <video
        ref={video}
        src={SHEET_VIDEO}
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
        tabIndex={-1}
        className="pointer-events-none fixed left-0 top-0 h-px w-px opacity-0"
      />
      {FALL.map((_, i) => (
        <div
          key={i}
          ref={(el) => {
            cards.current[i] = el;
          }}
          aria-hidden="true"
          className="moment"
          style={cellStyle(i)}
        >
          <canvas
            ref={(el) => {
              canvases.current[i] = el;
            }}
            className="block h-full w-full"
          />
        </div>
      ))}
    </div>
  );
}
