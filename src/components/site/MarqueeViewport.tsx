"use client";

import { useEffect, useRef } from "react";

/** Pauses the infinite CSS marquee animation when scrolled off screen to save GPU/battery. */
export function MarqueeViewport({ reverse, children }: { reverse?: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => { el.toggleAttribute("data-paused", !entry.isIntersecting); },
      { rootMargin: "200px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className="marquee" data-reverse={reverse ? "" : undefined}>
      {children}
    </div>
  );
}
