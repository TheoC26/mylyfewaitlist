"use client";

import { useEffect, useRef } from "react";
import { APP_STORE_URL } from "@/lib/launch";
import { runEscapeLadder } from "@/lib/escapeInAppBrowser";
import { AppleLogo } from "@/components/site/icons";

/**
 * Shown only when app/download/page.jsx has already detected an Instagram user
 * agent server-side. Everyone else gets a plain server redirect and never
 * renders this.
 *
 * The shape of this page follows directly from what is actually true about
 * Instagram's WebView in 2026: every automatic escape is best-effort and Meta
 * keeps closing them, while the ⋯ menu works every time. So the automatic
 * attempt on mount is the optimistic path, the button re-runs the same ladder
 * with a genuine tap behind it (explicit gestures get through where scripted
 * navigations are swallowed), and the ⋯ instruction is always visible rather
 * than being revealed only after a failure — because there is no reliable
 * signal that tells us a failure happened.
 */
export default function InstagramBreakout() {
  const cancelRef = useRef(null);

  useEffect(() => {
    // navigateOnExhaust stays false here: if the automatic attempts fail we
    // must leave this page up, because it is the only thing telling the user
    // about the ⋯ menu.
    cancelRef.current = runEscapeLadder(APP_STORE_URL);
    return () => cancelRef.current?.();
  }, []);

  const handleTap = (event) => {
    // The anchor's own href is the ladder's last resort, so let the ladder
    // drive rather than navigating immediately underneath it.
    event.preventDefault();
    cancelRef.current?.();
    cancelRef.current = runEscapeLadder(APP_STORE_URL, {
      navigateOnExhaust: true,
    });
  };

  return (
    <main className="flex min-h-svh flex-col items-center justify-center bg-white px-5 text-center">
      <div>
        <h1 className="display text-[clamp(2.7rem,12vw,3.8rem)]">
          Get <b>MyLyfe</b>
        </h1>
        <p className="mx-auto mt-4 max-w-xs text-[17px] leading-[1.55] text-[#55555a]">
          Instagram&rsquo;s browser can&rsquo;t open the App Store directly.
        </p>
      </div>

      <a
        href={APP_STORE_URL}
        onClick={handleTap}
        className="get-app mt-8 w-full max-w-sm"
      >
        <AppleLogo className="-mt-0.5 h-[19px] w-auto" />
        Open the App Store
      </a>

      {/* The guaranteed path, and the only one that is not at Meta's mercy.
          Deliberately not hidden behind an "if that didn't work" disclosure:
          nothing tells us whether the attempts above succeeded, so the
          instruction has to be readable before the user needs it. */}
      <p className="mx-auto mt-7 max-w-xs text-[16px] leading-[1.6] text-[#55555a]">
        Still stuck? Tap{" "}
        <span aria-hidden="true" className="font-bold text-black">
          &#8943;
        </span>
        <span className="sr-only">the three dots menu</span> at the top right,
        then <span className="font-semibold text-black">Open in external browser</span>.
      </p>
    </main>
  );
}
