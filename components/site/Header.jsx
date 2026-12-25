"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/**
 * The bar across every page. Where the page has its own big download button
 * (`cta`, its element id), the small one here waits until that has scrolled
 * away, so there is always one on screen and never two. `plain` is for the
 * legal pages, which have no download button.
 */
export default function Header({ cta, plain = false }) {
  const [showCta, setShowCta] = useState(!cta && !plain);

  useEffect(() => {
    const target = cta && document.getElementById(cta);
    if (!target) return;
    const seen = new IntersectionObserver(([entry]) =>
      setShowCta(!entry.isIntersecting && entry.boundingClientRect.top < 0),
    );
    seen.observe(target);
    return () => seen.disconnect();
  }, [cta]);

  return (
    <header className={`site-header ${plain ? "site-header-plain" : ""}`}>
      <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between px-5 lg:px-10">
        <Link href="/" className="text-[22px] font-bold tracking-[-0.045em]">
          MyLyfe
        </Link>
        <nav aria-label="Main" className="flex items-center gap-6 text-[15px] font-medium">
          <Link href="/about" className={`site-link ${showCta ? "hidden sm:block" : ""}`}>
            About
          </Link>
          <Link href="/support" className={`site-link ${showCta ? "hidden sm:block" : ""}`}>
            Support
          </Link>
          {!plain && (
            <a
              href="/download"
              tabIndex={showCta ? 0 : -1}
              aria-hidden={!showCta}
              className={`site-get ${showCta ? "" : "site-get-away"}`}
            >
              Get the app
            </a>
          )}
        </nav>
      </div>
    </header>
  );
}
