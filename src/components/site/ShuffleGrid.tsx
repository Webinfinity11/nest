"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Flip } from "gsap/Flip";

gsap.registerPlugin(Flip);

/** One photo per system we build; the grid reshuffles while it is on screen. */
const PHOTOS = ["bms-1", "solar-1", "ev-1", "power-1", "home-1", "bms-2", "solar-2", "power-2", "home-2"];

const shuffle = (list: string[]) => {
  const next = [...list];
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
};

export function ShuffleGrid() {
  const grid = useRef<HTMLDivElement>(null);
  const before = useRef<Flip.FlipState | null>(null);
  const [order, setOrder] = useState(PHOTOS);

  useEffect(() => {
    const el = grid.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const step = () => {
      if (document.hidden) return;
      before.current = Flip.getState(el.children);
      setOrder(shuffle);
    };
    // Only shuffles while the grid is visible, so it never moves unseen or costs anything off screen.
    const io = new IntersectionObserver(([entry]) => {
      clearInterval(timer);
      if (entry.isIntersecting) timer = setInterval(step, 3000);
    });
    io.observe(el);
    return () => { io.disconnect(); clearInterval(timer); };
  }, []);

  useLayoutEffect(() => {
    if (!before.current) return;
    const tween = Flip.from(before.current, { duration: 1.3, ease: "expo.out" });
    before.current = null;
    return () => { tween.kill(); };
  }, [order]);

  return (
    <div ref={grid} className="shuffle" aria-hidden>
      {order.map((id) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={id} src={`/about/${id}.webp`} alt="" width={640} height={400} loading="lazy" decoding="async" />
      ))}
    </div>
  );
}
