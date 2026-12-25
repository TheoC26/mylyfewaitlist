"use client";

import { useRef } from "react";
import { useFrame } from "@/lib/useFrame";
import LoopVideo from "./LoopVideo";
import { Rating } from "./Hero";

/** Two rows of clips sliding past each other as the page scrolls. */
export default function RealClips({ videos, rating }) {
  const section = useRef(null);
  const rows = useRef([]);
  const half = Math.ceil(videos.length / 2);
  const split = [videos.slice(0, half), videos.slice(half)];

  useFrame(section, ({ box, vh, now, still }) => {
    const through = still ? 0.5 : (vh - box.top) / (vh + box.height);
    const drift = still ? 0 : now / 90;
    rows.current.forEach((row, i) => {
      // Each row holds its clips twice, so wrapping at half is seamless.
      const loop = row.scrollWidth / 2;
      const moved = (through * 620 + drift) % loop;
      row.style.transform = `translate3d(${i ? moved - loop : -moved}px,0,0)`;
    });
  });

  if (videos.length < 8) return null;

  return (
    <section ref={section} className="relative overflow-hidden pb-[14svh] pt-[10svh]">
      <div className="mx-auto max-w-[1280px] px-5 lg:px-10">
        <h2 className="display text-[clamp(2.4rem,10.4vw,3.2rem)] lg:text-[clamp(3.4rem,5vw,4.6rem)]">
          These are all <b>real.</b>
        </h2>
        <p className="mt-5 max-w-[30rem] text-[17px] leading-[1.6] text-[#55555a] lg:text-[18px]">
          A few seconds each, sent in by some of the first people to join
          MyLyfe.
        </p>
      </div>

      <div className="mt-10 flex flex-col gap-3 lg:mt-14 lg:gap-4" aria-hidden="true">
        {split.map((clips, r) => (
          <div
            key={r}
            ref={(el) => {
              rows.current[r] = el;
            }}
            className="flex w-max will-change-transform"
          >
            {[...clips, ...clips].map((clip, i) => (
              <LoopVideo
                key={i}
                src={clip.videoUrl}
                poster={clip.posterUrl}
                margin="0px"
                className="relative mr-3 aspect-[3/4] w-[38vw] max-w-[230px] shrink-0 rounded-[16px] bg-[#e9e9ec] lg:mr-4"
              />
            ))}
          </div>
        ))}
      </div>

      <figure className="mx-auto mt-[12svh] max-w-[860px] px-5 text-center lg:px-10">
        <blockquote className="display text-[clamp(1.6rem,6.6vw,2rem)] !leading-[1.25] lg:text-[2.6rem]">
          “So happy to have a way to stay in touch with friends and family in
          an <b>easy and meaningful</b> way!”
        </blockquote>
        <figcaption className="mt-6 flex flex-col items-center gap-2 text-[15px] text-[#6b6b70]">
          App Store review
          <Rating rating={rating} />
        </figcaption>
      </figure>
    </section>
  );
}
