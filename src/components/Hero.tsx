"use client";
import { useRef } from "react";
import type { Content } from "@/content/types";
import { gsap, MOTION_OK, ScrollTrigger, SplitText, useGSAP } from "@/lib/gsap";
import { INTRO_DONE, stage } from "@/lib/stage";

export function Hero({ c }: { c: Content }) {
  const root = useRef<HTMLElement>(null);
  // The logotype's voice: the first clause heavy, the rest light.
  const [, lead, rest] = c.hero.title.match(/^(.+?[,.])\s+(.*)$/) ?? [null, c.hero.title, ""];

  useGSAP(
    (_, contextSafe) => {
      const mm = gsap.matchMedia();

      mm.add(MOTION_OK, () => {
        // Nothing to bring in on a repeat visit: the copy is already there.
        if (!("intro" in document.documentElement.dataset)) return;
        const h1 = root.current!.querySelector("h1")!;
        const rest = gsap.utils.toArray<HTMLElement>("[data-in]", root.current);
        gsap.set([".hero-shade", h1, rest], { opacity: 0 });

        const enter = contextSafe!(() => {
          const split = SplitText.create(h1, { type: "lines" });
          gsap
            .timeline({ defaults: { ease: "expo.out" }, onComplete: () => split.revert() })
            .set(h1, { opacity: 1 })
            .to(".hero-shade", { opacity: 1, duration: 0.8, ease: "none" }, 0)
            // Each line is uncovered along the mark's 35deg cut.
            .fromTo(
              split.lines,
              { clipPath: "polygon(0% -10%, 0% -10%, -25% 115%, -25% 115%)", x: -28 },
              { clipPath: "polygon(0% -10%, 130% -10%, 105% 115%, -25% 115%)", x: 0, duration: 1, stagger: 0.11 },
              0,
            )
            .fromTo(rest[0], { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.8 }, 0.38)
            .fromTo(rest[1], { opacity: 0 }, { opacity: 1, duration: 0.7 }, 0.55);
        });
        window.addEventListener(INTRO_DONE, enter, { once: true });
        return () => window.removeEventListener(INTRO_DONE, enter);
      });

      // Reduced motion: the building belongs to the hero only and leaves with it.
      mm.add("(prefers-reduced-motion: reduce)", () => {
        ScrollTrigger.create({
          trigger: root.current,
          start: "top top",
          end: "bottom 60%",
          onToggle: (self) => {
            stage.visible = self.isActive;
          },
        });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="top" className="hero shell">
      <div aria-hidden className="hero-shade" />
      <div className="md:w-[54%]">
        <h1 className="display">
          <span className="heavy">{lead}</span> <span className="light">{rest}</span>
        </h1>
        <p data-in className="lead mt-6 max-w-[34ch] text-haze md:mt-8">{c.hero.sub}</p>
        <div data-in className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-5 md:mt-10">
          <a href="#contact" className="cta cut-tr heavy bg-lamp px-7 py-4 text-ink whitespace-nowrap">{c.hero.cta}</a>
          <a href="#systems" className="hero-link py-3 text-ice">{c.hero.secondary}</a>
        </div>
      </div>
    </section>
  );
}
