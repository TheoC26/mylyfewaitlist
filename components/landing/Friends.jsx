"use client";

import { useEffect, useRef } from "react";
import { FRIEND_CLIP } from "@/lib/phones";
import { clamp, lerp, useFrame } from "@/lib/useFrame";
import {
  CameraPhone,
  FeedPhone,
  FriendPhone,
  MessagesPhone,
  growFriend,
} from "./Phone";

/** Rest tilt, drop from the row's top, and how much each drifts on scroll. */
const PHONES = [
  { say: ["Film it,", "then move on."], tilt: -5, drop: 70, drift: 50 },
  { say: ["See what they’re", "up to today."], tilt: 3, drop: 0, drift: -30 },
  { say: ["Miss someone?", "Nudge them."], tilt: -2.5, drop: 110, drift: 70 },
  { say: ["Watch it grow", "into something."], tilt: 5, drop: 30, drift: -10 },
];
const TREES = Array.from({ length: 9 }, (_, i) => `/moments/tree-${i + 1}.png`);

export default function Friends() {
  const row = useRef(null);
  const phones = useRef([]);
  const friend = useRef(null);
  const size = useRef(8);

  // Loaded ahead, so the tree never blinks between sizes.
  useEffect(() => {
    const kept = TREES.map((src) => {
      const img = new Image();
      img.src = src;
      return img;
    });
    return () => kept.splice(0);
  }, []);

  useFrame(row, ({ box, vh, still }) => {
    const wide = window.innerWidth >= 1024;
    const p = still ? 0.5 : clamp((vh - box.top) / (vh + box.height));
    phones.current.forEach((el, i) => {
      const { tilt, drop, drift } = PHONES[i];
      const from = lerp(1.9, 1, clamp(p * 2.4));
      el.style.transform = wide
        ? `translateY(${drop + (0.5 - p) * 2 * drift}px) rotate(${tilt * from}deg)`
        : `rotate(${tilt * 0.55}deg)`;
    });

    // On a phone the row swipes sideways, so the tree follows that instead.
    const across = row.current.scrollWidth - row.current.clientWidth;
    const grown = wide
      ? clamp((p - 0.22) / 0.4)
      : clamp((row.current.scrollLeft / (across || 1) - 0.55) / 0.42);
    const next = still ? 8 : Math.round(grown * 8);
    if (next !== size.current && friend.current) {
      const bigger = next > size.current;
      size.current = next;
      const tree = growFriend(friend.current, next);
      if (bigger)
        tree.animate(
          [
            { transform: "scale(0.9, 0.86)" },
            { transform: "scale(1.04, 1.06)", offset: 0.55 },
            { transform: "scale(1)" },
          ],
          { duration: 360, easing: "ease-out" },
        );
    }
  });

  const screens = [
    <CameraPhone key="camera" src="/moments/dinner.mp4" poster="/moments/dinner.jpg" />,
    <FeedPhone
      key="feed"
      clip={FRIEND_CLIP}
      src="/moments/walk.mp4"
      poster="/moments/walk.jpg"
    />,
    <MessagesPhone key="messages" />,
    <FriendPhone key="friend" phoneRef={friend} />,
  ];

  return (
    <section className="lights relative overflow-x-clip pb-[10svh] pt-[16svh] lg:pb-[24svh]">
      <div className="mx-auto max-w-[1280px] px-5 lg:grid lg:grid-cols-[auto_minmax(0,27rem)] lg:items-end lg:justify-between lg:gap-16 lg:px-10">
        <h2 className="display text-[clamp(2.7rem,12.4vw,3.8rem)] whitespace-nowrap lg:text-[clamp(4.2rem,7.2vw,6.8rem)]">
          Just for
          <br />
          <span className="ml-[0.55em] lg:ml-[1.1em]">
            your <b>people.</b>
          </span>
        </h2>
        <p className="mt-6 max-w-[27rem] text-[17px] leading-[1.6] text-[#55555a] lg:mb-4 lg:text-[18px]">
          Your roommates. Your family. Your best friend. Put them in circles, and choose who gets each clip. There’s no
          public feed and there are no ads. Ever.
        </p>
      </div>

      <div ref={row} className="phone-row">
        {PHONES.map(({ say }, i) => (
          <figure
            key={i}
            ref={(el) => {
              phones.current[i] = el;
            }}
            className="phone-stop"
          >
            <figcaption className="mb-4 pl-[6%] text-[18px] font-semibold leading-[1.25] tracking-[-0.025em] lg:text-[21px]">
              {say[0]}
              <br />
              {say[1]}
            </figcaption>
            {screens[i]}
          </figure>
        ))}
      </div>
    </section>
  );
}
