"use client";

import { asset } from "@/content/assets";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import type { Locale, Project, ProjectKind } from "@/content/types";
import { pageHref } from "@/content/pages";

const mod = (a: number, n: number) => ((a % n) + n) % n;
/** Which item a face shows, relative to the current one: front, right, back, left. */
const OFFSET = [0, 1, 2, -1];

type Props = {
  locale: Locale;
  title: string;
  kinds: Record<ProjectKind, string>;
  prev: string;
  next: string;
  more: string;
  projects: Project[];
};

/**
 * Finished projects on a four-faced cube that turns a quarter per project. Only four faces exist: the turn `k` picks
 * which face is in front, and every face is refilled relative to it, so any number of projects fits.
 */
export function ProjectCube({ locale, title, kinds, prev, next, more, projects }: Props) {
  const n = projects.length;
  const [k, setK] = useState(0);
  const [near, setNear] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const cube = useRef<HTMLDivElement>(null);
  const shades = useRef<(HTMLSpanElement | null)[]>([]);
  const turn = useRef({ r: 0 });
  const tween = useRef<gsap.core.Tween | null>(null);
  const busy = useRef(false);
  // Autoplay waits while any of these hold: pointer over the cube, focus inside, a drag, or the section off screen.
  const [hold, setHold] = useState({ hover: false, focus: false, away: true });
  const held = hold.hover || hold.focus || hold.away;
  const drag = useRef<{ x: number; r: number; id: number } | null>(null);

  // Writes the cube's turn and shades each face directly on its overlay opacity (avoids CSS custom-property recalc).
  const paint = useCallback(() => {
    const el = cube.current;
    if (!el) return;
    const { r } = turn.current;
    el.style.transform = `translateZ(calc(var(--w) / -2)) rotateY(${r}deg)`;
    for (let f = 0; f < 4; f++) {
      const shade = shades.current[f];
      if (!shade) continue;
      const away = 1 - Math.cos(((f * 90 + r) * Math.PI) / 180);
      shade.style.opacity = String(Math.min(0.85, away * 0.7));
    }
  }, []);

  const go = useCallback((target: number, snap = false) => {
    busy.current = true;
    setK(target);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    tween.current?.kill();
    tween.current = gsap.to(turn.current, {
      r: -90 * target,
      duration: reduce ? 0 : snap ? 0.55 : 1.15,
      ease: snap ? "power3.out" : "power4.inOut",
      onUpdate: paint,
      onComplete: () => {
        tween.current = null;
        busy.current = false;
      },
    });
  }, [paint]);

  const step = useCallback((dir: 1 | -1) => {
    if (!busy.current && !drag.current) go(k + dir);
  }, [go, k]);

  useEffect(() => {
    paint();
    return () => { tween.current?.kill(); };
  }, [paint]);

  // The cube's depth equals its width, so the faces need the stage width as a length.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => el.style.setProperty("--w", `${entry.contentRect.width}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // The progress bar under the project is the autoplay clock: when its fill animation ends, the cube turns.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setHold((h) => ({ ...h, away: !entry.isIntersecting })), { threshold: 0.4 });
    const preload = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setNear(true);
      preload.disconnect();
    }, { rootMargin: "400px 0px" });
    io.observe(el);
    preload.observe(el);
    return () => { io.disconnect(); preload.disconnect(); };
  }, []);

  const onDown = (e: React.PointerEvent) => {
    if (busy.current || (e.pointerType === "mouse" && e.button !== 0)) return;
    drag.current = { x: e.clientX, r: turn.current.r, id: e.pointerId };
    stage.current?.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    // A quarter of a degree per pixel, never more than one face either way.
    turn.current.r = d.r + gsap.utils.clamp(-90, 90, (e.clientX - d.x) * 0.25);
    paint();
  };
  const onUp = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    const moved = turn.current.r - d.r;
    if (Math.abs(moved) < 0.5) {
      turn.current.r = d.r;
      paint();
      return;
    }
    go(k + (moved < -20 ? 1 : moved > 20 ? -1 : 0), true);
  };

  const current = projects[mod(k, n)];
  return (
    <section aria-labelledby="portfolio-title" className="portfolio shell">
      <div className="portfolio-copy" data-held={held ? "" : undefined}>
        <h2 id="portfolio-title" className="portfolio-title heavy">{title}</h2>
        <div key={mod(k, n)} className="portfolio-project" aria-live="polite">
          <ul className="portfolio-kinds">
            {current.kinds.map((kind) => <li key={kind}>{kinds[kind]}</li>)}
          </ul>
          <h3 className="portfolio-name heavy">{current.name}</h3>
          <p className="portfolio-scope">{current.scope}</p>
          {current.vendor && <p className="portfolio-vendor">{current.vendor}</p>}
        </div>
        <div className="portfolio-foot">
          <ol className="portfolio-progress" aria-hidden>
            {projects.map((p, i) => (
              <li key={p.name} data-state={i === mod(k, n) ? "now" : i < mod(k, n) ? "done" : undefined}>
                {i === mod(k, n) && <span key={k} onAnimationEnd={() => step(1)} />}
              </li>
            ))}
          </ol>
          <div className="portfolio-nav">
            <div className="portfolio-arrows">
              <button type="button" aria-label={prev} onClick={() => step(-1)}>
                <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden><path d="M11 3.5 5.5 9l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
              <button type="button" aria-label={next} onClick={() => step(1)}>
                <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden><path d="M7 3.5 12.5 9 7 14.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
            </div>
            <Link href={pageHref(locale, "portfolio")} className="portfolio-all cta cut-tr heavy">
              {more}
            </Link>
          </div>
        </div>
      </div>
      <div ref={stage} className="cube-stage" role="group" aria-roledescription="carousel" aria-label={title} tabIndex={0}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        onPointerEnter={(e) => e.pointerType === "mouse" && setHold((h) => ({ ...h, hover: true }))}
        onPointerLeave={(e) => e.pointerType === "mouse" && setHold((h) => ({ ...h, hover: false }))}
        onFocus={() => setHold((h) => ({ ...h, focus: true }))} onBlur={() => setHold((h) => ({ ...h, focus: false }))}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
          if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
        }}>
        <div ref={cube} className="cube">
          {OFFSET.map((_, f) => {
            const item = projects[mod(k + OFFSET[mod(f - k, 4)], n)];
            return (
              <div key={f} className="cube-face" style={{ transform: `rotateY(${f * 90}deg) translateZ(calc(var(--w) / 2))` }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={asset("portfolio", item.photo ?? "")} alt={f === mod(k, 4) ? item.name : ""} width={1280} height={800} draggable={false} loading={near ? "eager" : "lazy"} decoding="async" />
                <span ref={(el) => { shades.current[f] = el; }} className="cube-shade" aria-hidden />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
