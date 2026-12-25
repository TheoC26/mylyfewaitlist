"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A silent looping clip that only loads and plays near the screen. The still
 * stays painted underneath, so blocked autoplay, Low Power Mode or a failed
 * load leaves a photo and never a black box.
 */
export default function LoopVideo({
  src,
  poster,
  className = "",
  margin = "25%",
  eager = false,
}) {
  const box = useRef(null);
  const video = useRef(null);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new IntersectionObserver(
      ([entry]) => {
        setNear(entry.isIntersecting);
        if (!entry.isIntersecting) setReady(false);
      },
      { rootMargin: margin },
    );
    seen.observe(box.current);
    return () => seen.disconnect();
  }, [margin]);

  // Browsers pause silent video to save power, and don't start it again.
  useEffect(() => {
    const el = video.current;
    if (!el) return;
    const play = () => {
      if (document.visibilityState === "visible" && el.paused)
        el.play().catch(() => {});
    };
    play();
    el.addEventListener("pause", play);
    document.addEventListener("visibilitychange", play);
    return () => {
      el.removeEventListener("pause", play);
      document.removeEventListener("visibilitychange", play);
    };
  }, [near]);

  return (
    <div ref={box} className={`overflow-hidden ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={poster}
        alt=""
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover"
      />
      {near && (
        <video
          ref={video}
          src={src}
          muted
          loop
          autoPlay
          playsInline
          preload="auto"
          onPlaying={() => setReady(true)}
          className="absolute inset-0 h-full w-full object-cover transition-opacity duration-500"
          style={{ opacity: ready ? 1 : 0 }}
        />
      )}
    </div>
  );
}
