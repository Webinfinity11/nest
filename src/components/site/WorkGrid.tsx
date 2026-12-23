"use client";

import { asset } from "@/content/assets";
import { useRef, useSyncExternalStore } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export type WorkItem = { name: string; scope: string; photo: string };

/**
 * Photos are all 16:10; cropping them to a mix of shapes gives the masonry its rhythm. The six shapes
 * are chosen so the columns end level both in three columns (0+3, 1+4, 2+5) and in two (0+2+4, 1+3+5).
 */
const SHAPES = ["4 / 5", "8 / 7", "16 / 10", "4 / 3", "8 / 9", "3 / 4"];

const QUERIES = ["(min-width: 1024px)", "(min-width: 600px)"];
const subscribe = (cb: () => void) => {
  const lists = QUERIES.map((q) => window.matchMedia(q));
  lists.forEach((l) => l.addEventListener("change", cb));
  return () => lists.forEach((l) => l.removeEventListener("change", cb));
};
const columnCount = () => (window.matchMedia(QUERIES[0]).matches ? 3 : window.matchMedia(QUERIES[1]).matches ? 2 : 1);

/**
 * Masonry of projects. Items are dealt into columns round-robin (not CSS `columns`, which fills
 * one column before the next), and each card rises in once as it scrolls into view.
 */
export function WorkGrid({ items }: { items: WorkItem[] }) {
  const root = useRef<HTMLDivElement>(null);
  const cols = useSyncExternalStore(subscribe, columnCount, () => 3);
  const columns = Array.from({ length: cols }, (_, c) => items.map((item, i) => ({ item, i })).filter(({ i }) => i % cols === c));

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.set(".work-card", { autoAlpha: 0, y: 28 });
      ScrollTrigger.batch(".work-card", {
        start: "top 92%",
        once: true,
        onEnter: (els) => gsap.to(els, { autoAlpha: 1, y: 0, duration: 0.7, ease: "expo.out", stagger: 0.07, overwrite: true }),
      });
    });
    return () => mm.revert();
  }, { scope: root, dependencies: [cols], revertOnUpdate: true });

  return (
    <div ref={root} className="work-grid">
      {columns.map((col, c) => (
        <ul key={c} className="work-col">
          {col.map(({ item, i }) => (
            <li key={`${item.name}-${i}`} className="work-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={asset("portfolio", item.photo)} alt="" width={1280} height={800} loading={i < 3 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : undefined} decoding="async"
                className="work-photo" style={{ aspectRatio: SHAPES[i % SHAPES.length] }} />
              <div className="work-caption">
                <h2 className="work-name heavy">{item.name}</h2>
                <p className="work-scope">{item.scope}</p>
              </div>
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}
