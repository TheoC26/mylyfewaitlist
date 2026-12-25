import { AppleLogo, Star } from "@/components/site/icons";
import { FeedPhone } from "./Phone";
import { HERO_CLIP } from "@/lib/phones";

/**
 * Where each card rests round the phone: center x and y as a percent of the
 * hero, and width in px, for wide screens and then for phones. Order follows
 * lib/moments.js.
 */
const SPOTS = [
  { x: 57, y: 27, w: 158, mx: 9, my: 59, mw: 104, rot: -8 },
  { x: 2, y: 92, w: 112, mx: 103, my: 102, mw: 76, rot: 11 },
  { x: 51.5, y: 70, w: 172, mx: 12, my: 85, mw: 118, rot: 7, front: true },
  { x: 81, y: 5, w: 118, mx: 70, my: 47, mw: 62, rot: 8 },
  { x: 91.5, y: 73, w: 164, mx: 90, my: 77, mw: 112, rot: -7, front: true },
  { x: 66, y: 6, w: 108, mx: 27, my: 48, mw: 62, rot: -11 },
  { x: 47, y: 94, w: 128, mx: -4, my: 73, mw: 78, rot: -9 },
  { x: 100, y: 48, w: 128, mx: 103, my: 66, mw: 78, rot: -12 },
  { x: 66, y: 98, w: 124, mx: 30, my: 96, mw: 88, rot: -5, front: true },
  { x: 82, y: 100, w: 138, mx: 72, my: 95, mw: 92, rot: 8, front: true },
  { x: 100, y: 96, w: 122, mx: 103, my: 90, mw: 78, rot: 5 },
  { x: 97, y: 3, w: 112, mx: 101, my: 43, mw: 58, rot: -8 },
  { x: 49, y: 9, w: 96, mx: 0, my: 45, mw: 58, rot: 12 },
  { x: 31, y: 101, w: 112, mx: -3, my: 98, mw: 78, rot: 7 },
  { x: 16, y: 98, w: 100, mx: 50, my: 100, mw: 80, rot: -10 },
  { x: 92, y: 24, w: 150, mx: 92, my: 55, mw: 96, rot: 9 },
];

export function Rating({ rating, className = "" }) {
  if (!rating) return null;
  return (
    <p className={`flex items-center gap-2 text-[15px] text-[#6b6b70] ${className}`}>
      <span className="flex text-black" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <Star key={i} className="h-4 w-4" />
        ))}
      </span>
      <span>
        <span className="font-semibold text-black">{rating.stars}</span> from{" "}
        {rating.count} App Store ratings
      </span>
    </p>
  );
}

export function GetApp({ className = "", id }) {
  // A plain link: /download redirects, and handles Instagram's browser.
  return (
    <a id={id} href="/download" className={`get-app ${className}`}>
      <AppleLogo className="-mt-0.5 h-[19px] w-auto" />
      Download for iPhone
    </a>
  );
}

export default function Hero({ rating }) {
  return (
    <section className="hero relative">
      <div className="hero-copy relative z-20">
        <h1 className="display text-[clamp(2.7rem,11.6vw,3.6rem)] lg:text-[clamp(3.2rem,min(5.3vw,9.6svh),5.2rem)]">
          Your life, a few <b>seconds</b> at&nbsp;a&nbsp;time.
        </h1>
        <p className="mt-5 max-w-[29rem] text-[17px] leading-[1.55] text-[#55555a] lg:mt-7 lg:text-[19px]">
          MyLyfe is a video diary you share with your closest friends. Film the
          small moments as they happen. Every month, watch your month play back as a
          montage.
        </p>
        <GetApp id="hero-cta" className="mt-7 w-full sm:w-auto lg:mt-9" />
        <Rating rating={rating} className="mt-4 justify-center sm:justify-start" />
      </div>

      <div className="hero-phone">
        <FeedPhone
          clip={HERO_CLIP}
          src="/moments/hug.mp4"
          poster="/moments/hug.jpg"
        />
      </div>

      {SPOTS.map((s, i) => (
        <span
          key={i}
          aria-hidden="true"
          data-slot={`hero-${i}`}
          data-rot={s.rot}
          data-front={s.front ? "true" : "false"}
          className="hero-spot"
          style={{
            "--x": `${s.x}%`,
            "--y": `${s.y}%`,
            "--w": `${s.w}px`,
            "--mx": `${s.mx}%`,
            "--my": `${s.my}%`,
            "--mw": `${s.mw}px`,
          }}
        />
      ))}
    </section>
  );
}
