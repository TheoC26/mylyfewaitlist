"use client";

import { useEffect, useRef, useState } from "react";

// Goes through /download so Instagram's in-app browser gets its way out.
const GET_APP = "/download";

// How long the page waits to be hidden by the app opening before deciding
// the app isn't there.
const APP_WAIT_MS = 1600;

/**
 * The buttons under a circle invite.
 *
 * With the app installed, iOS opens these links straight in the app, so most
 * people who see this page don't have it. The page still can't know for sure,
 * so it starts with both buttons and only shows the "come back to this link"
 * steps once someone shows they're new: they tap Get MyLyfe, or they tap
 * Join and the app doesn't open.
 *
 * `platform` comes from the request's user agent: "ios", "mac" (which might
 * be an iPad asking for the desktop site), or "other".
 */
export default function CircleJoinActions({
  code,
  circleName,
  color,
  ink,
  platform,
}) {
  const [step, setStep] = useState(platform === "ios" ? "choose" : "elsewhere");
  const waiting = useRef(null);

  useEffect(() => {
    // iPads on the desktop site say they're a Mac. A Mac has no touch points.
    if (platform === "mac" && navigator.maxTouchPoints > 1) setStep("choose");
  }, [platform]);

  useEffect(() => {
    // The page going to the background means the app opened. Back to the
    // buttons, in case the steps were showing.
    const onHide = () => {
      if (document.visibilityState !== "hidden") return;
      clearTimeout(waiting.current);
      setStep((s) => (s === "elsewhere" ? s : "choose"));
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      clearTimeout(waiting.current);
    };
  }, []);

  function openApp() {
    beacon("join_tapped");
    clearTimeout(waiting.current);
    window.location.href = `mylyfeapp://c/${code}`;
    waiting.current = setTimeout(() => {
      if (document.visibilityState === "visible") setStep("new");
    }, APP_WAIT_MS);
  }

  const primary =
    "flex h-[52px] w-full items-center justify-center rounded-2xl text-[16px] font-semibold";
  const secondary =
    "flex h-[52px] w-full items-center justify-center rounded-2xl bg-[#f4f4f6] text-[16px] font-semibold text-black";

  if (step === "elsewhere") {
    return (
      <p className="mt-8 w-full rounded-2xl bg-[#f4f4f6] px-5 py-4 text-[15px] leading-6 text-black/60">
        MyLyfe is an iPhone app. Open this link on your iPhone to join{" "}
        {circleName}.
      </p>
    );
  }

  if (step === "new") {
    return (
      <div className="mt-8 flex w-full flex-col gap-3">
        <ol className="flex w-full flex-col gap-4 rounded-2xl bg-[#f4f4f6] px-5 py-5 text-left">
          <Step n={1} color={color} ink={ink}>
            Get MyLyfe from the App Store
          </Step>
          <Step n={2} color={color} ink={ink}>
            Sign up with your phone number
          </Step>
          <Step n={3} color={color} ink={ink}>
            <span className="font-semibold text-black">
              Come back and tap this link again
            </span>{" "}
            to join {circleName}
          </Step>
        </ol>
        <a
          href={GET_APP}
          onClick={() => beacon("get_app_tapped")}
          className={primary}
          style={{ backgroundColor: color, color: ink }}
        >
          Get MyLyfe
        </a>
        <button
          type="button"
          onClick={openApp}
          className="mt-1 h-[44px] text-[15px] font-medium text-black/50"
        >
          I already have MyLyfe
        </button>
      </div>
    );
  }

  return (
    <div className="mt-8 flex w-full flex-col gap-3">
      <button
        type="button"
        onClick={openApp}
        className={primary}
        style={{ backgroundColor: color, color: ink }}
      >
        Join in MyLyfe
      </button>
      <button
        type="button"
        onClick={() => {
          beacon("get_app_tapped");
          setStep("new");
        }}
        className={secondary}
      >
        Get MyLyfe
      </button>
    </div>
  );
}

function Step({ n, color, ink, children }) {
  return (
    <li className="flex items-start gap-3 text-[15px] leading-6 text-black/70">
      <span
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold"
        style={{ backgroundColor: color, color: ink }}
      >
        {n}
      </span>
      <span>{children}</span>
    </li>
  );
}

/**
 * Tells the site which button was tapped. Only the action name is sent, and
 * sendBeacon survives the page navigating away. See lib/linkAnalytics.js.
 */
function beacon(action) {
  try {
    navigator.sendBeacon?.("/api/link-event", JSON.stringify({ action }));
  } catch {
    // Measurement never gets in the way of joining.
  }
}
