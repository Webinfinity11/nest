"use client";

import { asset } from "@/content/assets";
import { useRef, type CSSProperties } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import type { Content } from "@/content/types";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Services as a stack of cards: each card sticks a little lower than the one before, the next one slides over it, and
 * the cards underneath shrink as the stack grows. On phones they are a plain list.
 */
export function ServiceStack({ s }: { s: Content["services"] }) {
  const root = useRef<HTMLOListElement>(null);
  const total = s.list.length;

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
      const cards = gsap.utils.toArray<HTMLElement>(".stack-card", root.current);
      cards.slice(0, -1).forEach((card, i) => {
        gsap.to(card, {
          scale: 1 - (total - 1 - i) * 0.03,
          ease: "none",
          scrollTrigger: { trigger: card.parentElement, start: "top top", endTrigger: root.current, end: "bottom bottom", scrub: true },
        });
      });
    });
    return () => mm.revert();
  }, { scope: root });

  return (
    <section aria-labelledby="services-title" className="services">
      <div className="shell">
        <h2 id="services-title" className="title heavy text-ink">{s.title}</h2>
        <p className="lead mt-6 max-w-[62ch] text-slate">{s.intro}</p>
      </div>
      <ol ref={root} className="stack shell" style={{ "--n": total } as CSSProperties}>
        {s.list.map((item, i) => (
          <li key={item.photo} className="stack-item" style={{ "--i": i } as CSSProperties}>
            <article className="stack-card">
              <div className="stack-text">
                <h3 className="stack-name heavy">{item.name}</h3>
                <p className="stack-sub">{item.sub}</p>
                <p className="stack-body">{item.body}</p>
                <p className="stack-label">{s.pointsLabel}</p>
                <ul className="stack-points">
                  {item.points.map((point) => <li key={point}>{point}</li>)}
                </ul>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={asset("services", item.photo)} alt="" width={1280} height={800} loading="lazy" decoding="async" className="stack-photo" />
            </article>
          </li>
        ))}
      </ol>
    </section>
  );
}
