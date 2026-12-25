"use client";

import { useEffect, useRef } from "react";

/**
 * Runs `draw` on every frame while `ref`'s element is on or near the screen,
 * and not at all otherwise. `draw` gets the element's box, the window height
 * and the seconds since the last frame, so callers never measure twice.
 *
 * With reduced motion it runs once per layout change with `still` true, so a
 * section can set a finished, unmoving state.
 */
export function useFrame(ref, draw) {
  const latest = useRef(draw);
  useEffect(() => {
    latest.current = draw;
  });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let last = 0;

    const run = (now) => {
      // Leaving the page empties refs a moment before this is told to stop.
      if (!el.isConnected) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      latest.current({
        box: el.getBoundingClientRect(),
        vh: window.innerHeight,
        dt,
        now,
        still: reduce.matches,
      });
      raf = reduce.matches ? 0 : requestAnimationFrame(run);
    };
    const start = () => {
      if (!raf) {
        last = 0;
        raf = requestAnimationFrame(run);
      }
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const seen = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) return start();
        // One last draw, so a jump down the page never leaves it half done.
        if (raf) run(performance.now());
        stop();
      },
      { rootMargin: "20% 0px" },
    );
    seen.observe(el);
    const again = () => {
      if (reduce.matches) start();
    };
    window.addEventListener("resize", again);
    reduce.addEventListener("change", start);
    return () => {
      stop();
      seen.disconnect();
      window.removeEventListener("resize", again);
      reduce.removeEventListener("change", start);
    };
  }, [ref]);
}

export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t);
/** How far `v` is from `a` to `b`, held between 0 and 1. */
export const span = (v, a, b) => clamp((v - a) / (b - a || 1));
