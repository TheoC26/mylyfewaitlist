"use client";

import { useRef } from "react";
import { clamp, useFrame } from "@/lib/useFrame";

/** Words that come up from pale to black as they pass up the screen. */
function Lit({ children, className = "", as: Tag = "p" }) {
  const ref = useRef(null);
  const words = children.split(" ");

  useFrame(ref, ({ box, vh, still }) => {
    const spans = ref.current.children;
    // Starts as the first line clears the bottom, done by the middle.
    const p = still ? 1 : clamp((vh * 0.86 - box.top) / (vh * 0.3 + box.height));
    for (let i = 0; i < spans.length; i++) {
      const lit = clamp(p * (spans.length + 5) - i, 0, 5) / 5;
      spans[i].style.opacity = 0.14 + lit * 0.86;
    }
  });

  return (
    <Tag ref={ref} className={className}>
      {words.map((word, i) => (
        <span key={i} className={word.startsWith("*") ? "font-bold" : ""}>
          {word.replaceAll("*", "")}{" "}
        </span>
      ))}
    </Tag>
  );
}

export default function Story() {
  return (
    <section className="relative mx-auto max-w-[1280px] px-9 pb-[16svh] pt-[24svh] lg:px-10 lg:pt-[30svh]">
      <div
        data-story
        className="relative z-10 w-full max-w-[44rem] sm:max-lg:mx-auto"
      >
        <Lit className="veil display text-[clamp(1.75rem,7.2vw,2.1rem)] !leading-[1.24] lg:text-[2.9rem]">
          You don't need to remember *everything*...
        </Lit>
        <Lit className="veil display mt-[26svh] text-[clamp(1.75rem,7.2vw,2.1rem)] !leading-[1.24] lg:text-[2.9rem]">
          But wouldn't it be nice to *remember* a little more?
        </Lit>
        {/* <Lit className="display mt-[9svh] text-[clamp(1.75rem,7.2vw,2.1rem)] !leading-[1.24] lg:text-[2.9rem]">
          You knew when graduation was. You never knew which knock would be
          *the* *last.*
        </Lit> */}
      </div>
    </section>
  );
}
