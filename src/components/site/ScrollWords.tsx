"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Text that lights up word by word as it scrolls through the viewport, tied to the scroll position both ways. */
export function ScrollWords({ text }: { text: string }) {
  const root = useRef<HTMLSpanElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(".scroll-word", { opacity: 0.16 }, {
        opacity: 1, ease: "none", stagger: 0.4,
        scrollTrigger: { trigger: root.current, start: "top 85%", end: "bottom 45%", scrub: 0.6 },
      });
    });
    return () => mm.revert();
  }, { scope: root });
  return (
    <span ref={root}>
      {text.split(" ").map((word, i) => (
        <span key={i} className="scroll-word">{word}{" "}</span>
      ))}
    </span>
  );
}
