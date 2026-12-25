"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { AppleLogo } from "@/components/site/icons";
import { APP_STORE_URL } from "@/lib/launch";

export default function UserProfileRedirectPage() {
  const { id } = useParams();
  const [showFallback, setShowFallback] = useState(false);

  useEffect(() => {
    if (!id) return;

    const deepLink = `mylyfeapp://userprofile/${id}`;

    // Attempt to open the app
    window.location.href = deepLink;

    // If the app doesn't open, show install UI
    const timeout = setTimeout(() => {
      setShowFallback(true);
    }, 1200);

    return () => clearTimeout(timeout);
  }, [id]);

  return (
    <main className="flex min-h-svh flex-col items-center justify-center bg-white px-5 text-center">
      <h1 className="display text-[clamp(2.7rem,12vw,3.8rem)]">
        {showFallback ? "Get" : "Opening"} <b>MyLyfe</b>
      </h1>
      <p className="mt-4 max-w-xs text-[17px] leading-[1.55] text-[#55555a]">
        {showFallback
          ? "This profile opens in the app."
          : "If nothing happens, we’ll help you install it."}
      </p>
      {showFallback && (
        <a href={APP_STORE_URL} className="get-app mt-8 w-full max-w-sm">
          <AppleLogo className="-mt-0.5 h-[19px] w-auto" />
          Download for iPhone
        </a>
      )}
    </main>
  );
}
