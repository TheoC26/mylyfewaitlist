"use client";

import { useEffect, useRef } from "react";
import { SHEET_VIDEO } from "@/lib/moments";
import { clamp, lerp, useFrame } from "@/lib/useFrame";

/**
 * The name, with footage playing inside the letters. White paper with black
 * type is laid over the video and screened, which leaves video only where the
 * type is. The footage slides up behind it as the page scrolls.
 */
export default function Wordmark() {
  const box = useRef(null);
  const video = useRef(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = video.current;
    const seen = new IntersectionObserver(([entry]) =>
      entry.isIntersecting ? el.play().catch(() => {}) : el.pause(),
    );
    seen.observe(box.current);
    return () => seen.disconnect();
  }, []);

  useFrame(box, ({ box: at, vh, still }) => {
    const p = still ? 0.4 : clamp((vh - at.top) / (vh + at.height));
    const travel = video.current.offsetHeight - at.height;
    video.current.style.transform = `translate3d(0, ${-lerp(0.04, 0.62, p) * travel}px, 0)`;
  });

  return (
    <div ref={box} aria-hidden="true" className="wordmark">
      <video
        ref={video}
        src={SHEET_VIDEO}
        poster="/moments/moments.jpg"
        muted
        loop
        playsInline
        preload="auto"
        tabIndex={-1}
        className="absolute left-0 top-0 w-full will-change-transform"
        style={{ aspectRatio: "2 / 3" }}
      />
      <span className="wordmark-type">MyLyfe</span>
    </div>
  );
}
