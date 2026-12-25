"use client";

import { useEffect, useRef } from "react";

/**
 * Marks the page while its footer is on screen, so globals.css can turn the
 * space past the end of the page black to match.
 */
export default function FooterSeen() {
  const ref = useRef(null);

  useEffect(() => {
    const root = document.documentElement;
    const seen = new IntersectionObserver(([entry]) => {
      root.dataset.footer = entry.isIntersecting ? "seen" : "away";
    });
    seen.observe(ref.current.parentElement);
    return () => {
      seen.disconnect();
      delete root.dataset.footer;
    };
  }, []);

  return <span ref={ref} hidden />;
}
