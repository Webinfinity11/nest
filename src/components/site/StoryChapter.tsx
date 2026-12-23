"use client";

import { asset } from "@/content/assets";
import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import type { Content } from "@/content/types";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type Chapter = Content["story"]["chapters"][number];

/**
 * One About chapter: a full-screen photo that stays put while it shrinks and its shade lifts,
 * a headline drifting up across it, then the chapter's text on the page.
 */
export function StoryChapter({ chapter, first }: { chapter: Chapter; first?: boolean }) {
  const root = useRef<HTMLElement>(null);
  const Heading = first ? "h1" : "h2";

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap
        .timeline({ scrollTrigger: { trigger: ".story-stage", start: "top top", end: "bottom top", scrub: true } })
        .fromTo(".story-media", { scale: 1 }, { scale: 0.85, ease: "none" }, 0)
        .fromTo(".story-shade", { opacity: 1 }, { opacity: 0, ease: "none" }, 0);

      const tl = gsap.timeline({ scrollTrigger: { trigger: ".story-copy", start: "top bottom", end: "bottom top", scrub: true } });
      tl.fromTo(".story-copy-inner", { y: 250 }, { y: -250, ease: "none", duration: 1 }, 0)
        .set(".story-copy-inner", { opacity: 0 }, 0)
        .to(".story-copy-inner", { opacity: 1, ease: "none", duration: 0.25 }, 0.25)
        .to(".story-copy-inner", { opacity: 0, ease: "none", duration: 0.25 }, 0.5);
    });
    return () => mm.revert();
  }, { scope: root });

  return (
    <section ref={root} className="story-chapter">
      <div className="story-stage">
        <div className="story-media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={asset("about-page", chapter.image)} alt="" width={2048} height={1280} decoding="async" loading={first ? "eager" : "lazy"} fetchPriority={first ? "high" : undefined} className="story-photo" />
          <div className="story-shade" aria-hidden />
        </div>
        <div className="story-copy">
          <div className="story-copy-inner">
            {chapter.kicker && <p className="story-kicker">{chapter.kicker}</p>}
            <Heading className="story-heading heavy">{chapter.heading}</Heading>
          </div>
        </div>
      </div>
      <div className="story-text shell">
        <div className="story-body">
          {chapter.body.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
        </div>
      </div>
    </section>
  );
}
