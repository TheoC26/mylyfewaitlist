"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/site/icons";
import { clamp, lerp, smooth, span, useFrame } from "@/lib/useFrame";

/**
 * When each line goes by, in screens of scrolling since the montage locked in
 * place. The second sets off while the first is still leaving, so there is
 * always something moving to say the page isn't over.
 */
const FIRST = [0.1, 1.8];
const SECOND = [0.8, 2.5];

/**
 * The film opens on a title, "This is your Lyfe", and these are the seconds
 * it lasts. On a phone our own words cross the picture, so there it starts
 * after the title. On a computer there's room for both.
 */
const TITLE = 2.75;
const roomy = () => window.matchMedia("(min-width: 1024px)").matches;

/** Lights is a switch. The fade itself is in globals.css, header included. */
const setLights = (dark) => {
  document.documentElement.dataset.lights = dark ? "down" : "up";
};

/**
 * Carries a line from below the screen to above it, at about the page's speed
 * near the edges and a quarter of it in the middle, where it gets read. It
 * fades in on the way up and is gone again before it meets the header.
 * Returns how visible it is, 0 to 1.
 */
const pass = (el, at, vh, [from, to]) => {
  const t = span(at, from * vh, to * vh) * 2 - 1;
  const slow = vh * 0.22;
  const rest = vh / 2 + el.offsetHeight / 2 - slow;
  const y = -(slow * t + rest * t * Math.abs(t));
  el.style.transform = `translate3d(0, calc(${y}px - 50%), 0)`;
  const shown = smooth(span(t, -0.82, -0.42)) * (1 - smooth(span(t, 0.22, 0.6)));
  el.style.opacity = shown;
  return shown;
};

/**
 * The montage. The cards land on it, it locks in place, and the words go by on
 * either side while it plays. The page goes dark for it and the lights come
 * back up after, the way the app does it. It's the one dark moment on the site.
 */
export default function Montage() {
  const section = useRef(null);
  const frame = useRef(null);
  const video = useRef(null);
  const dim = useRef(null);
  const first = useRef(null);
  const second = useRef(null);
  const playing = useRef(false);
  const volume = useRef(1);
  const [sound, setSound] = useState(false);

  useEffect(() => {
    // The still is a frame from just after the title.
    if (!roomy()) video.current.poster = "/moments/montage-still.jpg";
    // Leaving for another page mid-montage takes the dark header with it.
    return () => setLights(false);
  }, []);

  // Music shouldn't carry on from a tab nobody is looking at. Browsers also
  // pause silent video there, and don't start it again.
  useEffect(() => {
    const seen = () => {
      if (document.visibilityState === "hidden") video.current.pause();
      else if (playing.current) video.current.play().catch(() => {});
    };
    document.addEventListener("visibilitychange", seen);
    return () => document.removeEventListener("visibilitychange", seen);
  }, []);

  useFrame(section, ({ box, dt, still }) => {
    // Not the window's height, which changes on a phone as the address bar
    // comes and goes and would make the words hop.
    const vh = section.current.firstElementChild.offsetHeight;
    const length = box.height - vh;
    const at = -box.top;

    // With motion off it's one frame with the words beside it, so pick one
    // that shows a person.
    if (still) {
      video.current.poster = "/moments/montage-still.jpg";
      return;
    }

    // Full size by the time it locks, and nothing about it moves after that.
    const grown = smooth(span(at, -vh * 0.5, 0));
    frame.current.style.transform = `scale(${lerp(0.72, 1, grown)})`;

    dim.current.style.opacity = Math.max(
      pass(first.current, at, vh, FIRST),
      pass(second.current, at, vh, SECOND),
    );

    // Both flips happen while this fills the screen, with enough page left
    // for the fade to finish before an edge of it comes into view.
    const dark = at > vh * 0.12 && at < length - vh * 0.34;
    const el = video.current;
    if (dark !== playing.current) {
      playing.current = dark;
      setLights(dark);
      // From the top each time the lights go down on it.
      if (dark) {
        el.currentTime = roomy() ? 0 : TITLE;
        el.play().catch((error) => {
          // Some browsers want a new tap before they play sound again.
          if (error.name !== "NotAllowedError") return;
          el.muted = true;
          setSound(false);
          el.play().catch(() => {});
        });
      }
    }

    // The music fades with the lights. Counted here because iPhones ignore
    // a page setting the volume, and there it just stops at the end.
    volume.current = clamp(volume.current + (dark ? dt : -dt) / 0.6);
    el.volume = volume.current;
    const gone = box.bottom < 0 || box.top > vh;
    if (!dark && !el.paused && (gone || volume.current === 0)) el.pause();
  });

  const toggle = () => {
    // Set here as well as below: iPhones only allow it during the tap itself.
    video.current.muted = sound;
    if (playing.current) video.current.play().catch(() => {});
    setSound(!sound);
  };

  return (
    <section
      ref={section}
      className="montage-room lights relative h-[350lvh] motion-reduce:h-lvh"
    >
      <div className="sticky top-0 flex h-lvh items-center justify-center overflow-hidden">
        <div data-slot="reel" className="montage-frame">
          <div
            ref={frame}
            className="relative h-full w-full overflow-hidden rounded-[22px] bg-black lg:rounded-[28px]"
          >
            <video
              ref={video}
              src="/moments/montage.mp4"
              poster="/moments/montage.jpg"
              muted={!sound}
              loop
              playsInline
              preload="metadata"
              aria-label="An example monthly montage: a run, a toast on the beach, a kayak, a concert and two friends hugging in the street"
              className="h-full w-full object-cover"
            />
            <div ref={dim} className="montage-dim" />
            <button
              type="button"
              onClick={toggle}
              aria-label={sound ? "Mute the montage" : "Play the montage's music"}
              className="montage-sound phone-glass-gray"
            >
              <Icon name={sound ? "volume" : "muted"} className="h-5 w-5" />
            </button>
          </div>
        </div>
        <h2 ref={first} className="montage-line display">
          Your lyfe makes a pretty good movie.
        </h2>
        <p ref={second} className="montage-line display">
          Born on the 9th? Enjoy a new montage <b>every 9th.</b>
        </p>
      </div>
    </section>
  );
}
