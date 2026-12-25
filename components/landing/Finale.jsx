"use client";

import { useEffect, useRef } from "react";
import { M, cellStyle } from "@/lib/moments";
import { GetApp } from "./Hero";

/** What falls into the pile: cards by cell, and things from the app. */
const CARDS = [M.hug, M.pool, M.toast, M.car, M.kayak, M.leaf, M.dinner, M.walk, M.beach, M.bikes, M.concert, M.flowers];
const BITS = ["❤️", "🔥", "😭", "👏", "🥹", "😂"];
/** A phone only has room for this many of each before they reach the button. */
const NARROW = { cards: 7, bits: 4 };

/**
 * The last thing on the page: the moments drop in and pile up along the
 * bottom edge, and a mouse can pick them up and throw them. Real physics from
 * matter-js, loaded only when someone gets near.
 */
function Pile() {
  const box = useRef(null);
  const pieces = useRef([]);

  useEffect(() => {
    const el = box.current;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let gone = false;
    let teardown = null;

    const build = async () => {
      const Matter = (await import("matter-js")).default;
      if (gone || !el.isConnected) return;
      const { Bodies, Body, Composite, Constraint, Engine, Query } = Matter;
      const engine = Engine.create({ gravity: { y: 1.15 }, enableSleeping: true });
      // CSS hides the extras on a phone, and a hidden one has no width.
      const nodes = pieces.current.filter((node) => node.offsetWidth);
      const W = el.clientWidth;
      const H = el.clientHeight;

      const wall = { isStatic: true, friction: 0.6 };
      Composite.add(engine.world, [
        Bodies.rectangle(W / 2, H + 50, W * 3, 100, wall),
        Bodies.rectangle(-50, H / 2 - 800, 100, H + 2400, wall),
        Bodies.rectangle(W + 50, H / 2 - 800, 100, H + 2400, wall),
      ]);

      const bodies = nodes.map((node, i) => {
        const w = node.offsetWidth;
        const h = node.offsetHeight;
        const x = W * (0.08 + 0.84 * (((i * 7) % nodes.length) / (nodes.length - 1)));
        const y = -h - i * 95;
        const look = { restitution: 0.28, friction: 0.5, density: 0.001, angle: ((i * 37) % 60) / 60 - 0.5 };
        const body = node.dataset.round
          ? Bodies.circle(x, y, w / 2, look)
          : Bodies.rectangle(x, y, w, h, { ...look, chamfer: { radius: 14 } });
        Body.setAngularVelocity(body, (i % 2 ? 1 : -1) * 0.03);
        node.style.visibility = "visible";
        return body;
      });
      Composite.add(engine.world, bodies);

      // Picking one up. Mouse only: on a touch screen a drag is a scroll.
      let held = null;
      const point = (e) => {
        const r = el.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      };
      const down = (e) => {
        const at = point(e);
        const body = Query.point(bodies, at).at(-1);
        if (!body) return;
        for (const b of bodies) Matter.Sleeping.set(b, false);
        if (e.pointerType !== "mouse") {
          Body.setVelocity(body, { x: (body.position.x < W / 2 ? 1 : -1) * 3, y: -13 });
          Body.setAngularVelocity(body, 0.12);
          return;
        }
        e.preventDefault();
        held = Constraint.create({
          pointA: at,
          bodyB: body,
          pointB: { x: at.x - body.position.x, y: at.y - body.position.y },
          stiffness: 0.12,
          damping: 0.08,
        });
        Composite.add(engine.world, held);
      };
      const move = (e) => {
        if (held) held.pointA = point(e);
      };
      const up = () => {
        if (held) Composite.remove(engine.world, held);
        held = null;
      };
      el.addEventListener("pointerdown", down);
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);

      let raf = 0;
      let last = 0;
      let owed = 0;
      const STEP = 1000 / 60;
      const tick = (now) => {
        // Fixed steps, so it falls at the same speed on any screen.
        owed = Math.min(owed + (last ? now - last : STEP), STEP * 4);
        last = now;
        while (owed >= STEP) {
          // Each piece leans back toward upright, so the faces end up readable.
          for (const b of bodies)
            if (!b.isSleeping)
              Body.setAngularVelocity(b, b.angularVelocity * 0.985 - Math.sin(b.angle) * 0.0042);
          Engine.update(engine, STEP);
          owed -= STEP;
        }
        bodies.forEach((b, i) => {
          nodes[i].style.transform = `translate3d(${b.position.x - nodes[i].offsetWidth / 2}px, ${b.position.y - nodes[i].offsetHeight / 2}px, 0) rotate(${b.angle}rad)`;
        });
        raf = requestAnimationFrame(tick);
      };
      const seen = new IntersectionObserver(([entry]) => {
        cancelAnimationFrame(raf);
        last = 0;
        if (entry.isIntersecting) raf = requestAnimationFrame(tick);
      });
      seen.observe(el);

      teardown = () => {
        cancelAnimationFrame(raf);
        seen.disconnect();
        el.removeEventListener("pointerdown", down);
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        Engine.clear(engine);
      };
    };

    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        build();
      },
      { rootMargin: "0px 0px -25% 0px" },
    );
    near.observe(el);

    // A new width needs new walls. Height changes on phones are the URL bar.
    let width = el.clientWidth;
    const resized = new ResizeObserver(() => {
      if (!teardown || !el.isConnected || Math.abs(el.clientWidth - width) < 40) return;
      width = el.clientWidth;
      teardown();
      teardown = null;
      build();
    });
    resized.observe(el);

    return () => {
      gone = true;
      near.disconnect();
      resized.disconnect();
      teardown?.();
    };
  }, []);

  return (
    <div ref={box} aria-hidden="true" className="pile">
      {[...CARDS, ...BITS].map((it, i) => {
        const card = typeof it === "number";
        return (
          <span
            key={i}
            ref={(el) => {
              pieces.current[i] = el;
            }}
            data-round={card ? undefined : "true"}
            className={`${card ? "pile-card" : "pile-bit"} ${
              (card ? i >= NARROW.cards : i - CARDS.length >= NARROW.bits)
                ? "pile-extra"
                : ""
            }`}
            style={card ? cellStyle(it) : undefined}
          >
            {card ? null : it}
          </span>
        );
      })}
    </div>
  );
}

export function ScanToGet({ className = "" }) {
  return (
    <div className={`hidden items-center gap-4 lg:flex ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/qr-download.svg"
        alt="QR code that opens MyLyfe in the App Store"
        width={92}
        height={92}
        className="h-[92px] w-[92px]"
      />
      <p className="text-left text-[15px] leading-[1.45] text-[#6b6b70]">
        On a computer?
        <br />
        Scan this.
        <br />
        You won't regret it.
      </p>
    </div>
  );
}

export default function Finale() {
  return (
    <section className="relative overflow-hidden pt-[8svh]">
      <div className="relative z-10 mx-auto flex max-w-[1080px] flex-col items-center px-5 text-center">
        <h2 className="display text-[clamp(2.7rem,12vw,3.7rem)] lg:text-[clamp(4.2rem,7vw,6.6rem)]">
          Today is a pretty average day.{" "}
          <b className="whitespace-nowrap">Film it anyway.</b>
        </h2>
        <div className="mt-9 flex w-full flex-col items-center justify-center gap-9 sm:w-auto lg:mt-12 lg:flex-row">
          <GetApp className="w-full sm:w-auto" />
          <ScanToGet />
        </div>
        <p className="mt-5 text-[15px] text-[#6b6b70]">
          Free on iPhone. Android is coming soon.
        </p>
      </div>
      <Pile />
    </section>
  );
}
