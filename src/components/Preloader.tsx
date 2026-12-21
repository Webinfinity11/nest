"use client";
import { useRef } from "react";
import type { Content } from "@/content/types";
import { gsap, useGSAP } from "@/lib/gsap";
import { INTRO_DONE, SCROLL_LOCK, SCROLL_UNLOCK, stage, STAGE_LOADED, STAGE_READY } from "@/lib/stage";
import { Mark } from "./stage/Mark";

const DOCKED = 800; // the pieces are all but home: from here the plan may fill
const CAP = 3500;
const SKIP = ["pointerdown", "keydown", "wheel", "touchstart"] as const;

const introDone = () => {
  stage.introDone = true;
  window.dispatchEvent(new Event(INTRO_DONE));
};

export function Preloader({ c }: { c: Content }) {
  const root = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLDivElement>(null);
  const ground = useRef<HTMLDivElement>(null);

  useGSAP((_, contextSafe) => {
    const html = document.documentElement;

    // Reduced motion or a repeat visit: the head script never asked for an intro.
    if (!("intro" in html.dataset)) {
      stage.rise = 1;
      const t = setTimeout(introDone, 0); // after every section has attached its listeners
      return () => clearTimeout(t);
    }

    stage.rise = 0;
    window.dispatchEvent(new Event(SCROLL_LOCK));

    /** The plan view is framed onto this rect, so the swap has nothing to correct. */
    const measure = () => {
      // Whole pixels, or the browser and the GPU round the half pixel of an odd window differently.
      const el = mark.current!;
      ["left", "top", "width", "translate"].forEach((k) => el.style.removeProperty(k));
      const r = el.getBoundingClientRect();
      const [x, y, size] = [Math.round(r.left), Math.round(r.top), Math.round(r.width)];
      el.style.cssText += `;left:${x}px;top:${y}px;width:${size}px;translate:none`;
      Object.assign(stage.plan, { x: x + size / 2, y: y + size / 2, size });
    };
    measure();
    window.addEventListener("resize", measure);

    // Four real milestones: script running, fonts, 3D code, first frame of the building.
    const start = performance.now();
    const done = new Set(["script"]);
    let changed = Infinity;
    const milestone = (name: string) => {
      if (done.has(name)) return;
      done.add(name);
      if (changed < Infinity) paint();
    };
    const paint = () => {
      changed = performance.now();
      mark.current?.style.setProperty("--fill", String(done.size / 4));
      root.current?.setAttribute("aria-valuenow", String(done.size * 25));
    };
    document.fonts.ready.then(() => milestone("fonts"));
    const onLoaded = () => milestone("code");
    const onReady = () => {
      milestone("code");
      milestone("frame");
    };
    window.addEventListener(STAGE_LOADED, onLoaded);
    window.addEventListener(STAGE_READY, onReady);
    if (stage.ready) onReady();

    let skipped = false;
    const skip = () => {
      skipped = true;
    };
    SKIP.forEach((e) => window.addEventListener(e, skip, { passive: true }));

    const detach = () => {
      gsap.ticker.remove(watch);
      window.removeEventListener("resize", measure);
      window.removeEventListener(STAGE_LOADED, onLoaded);
      window.removeEventListener(STAGE_READY, onReady);
      SKIP.forEach((e) => window.removeEventListener(e, skip));
    };

    const release = () => {
      delete html.dataset.intro;
      window.dispatchEvent(new Event(SCROLL_UNLOCK));
    };

    const leave = contextSafe!(() => {
      detach();
      try {
        sessionStorage.setItem("nest-intro", "1");
      } catch {}

      const seamless = stage.ready && stage.visible && window.scrollY < window.innerHeight / 2;
      if (!seamless) {
        // No building yet (or nobody looking at it): lift the cover and let the page stand on its own.
        stage.rise = 1;
        gsap.to(root.current, { opacity: 0, duration: 0.35, ease: "power2.out", onStart: introDone, onComplete: release });
        return;
      }
      measure();
      gsap
        .timeline()
        .to(ground.current, { opacity: 0, duration: 0.22, ease: "none" })
        // From here the same pixels are drawn by WebGL.
        .call(release)
        .to(stage, { rise: 1, duration: 2.3, ease: "power2.inOut" }, ">")
        .call(introDone, undefined, "<0.8")
        .timeScale(skipped ? 2.4 : 1);
    });

    const watch = () => {
      const now = performance.now();
      // The CSS assembly may have been running since before this script; animations know their own time.
      const flown = root.current?.querySelector("[data-piece]")?.getAnimations()[0]?.currentTime;
      if (changed === Infinity && (typeof flown === "number" ? flown : now - start) > DOCKED) paint();
      const complete = done.size === 4 && now - changed > 480;
      if (complete || skipped || now > CAP) leave();
    };
    gsap.ticker.add(watch);

    return () => {
      detach();
      window.dispatchEvent(new Event(SCROLL_UNLOCK));
    };
  });

  return (
    <div ref={root} className="preloader" role="progressbar" aria-label={c.preloader.label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}>
      <div ref={ground} className="pl-ground" />
      <div ref={mark} className="pl-mark">
        <div className="pl-zoom">
          {/* The two cuts, drawn right across the screen: the pieces travel along them. */}
          <svg className="pl-rails" viewBox="0 0 157.68 157.68" aria-hidden>
            <line x1="-2690" y1="2058" x2="2910" y2="-1862" />
            <line x1="-2800" y1="-1878" x2="2800" y2="2042" />
          </svg>
          <Mark className="pl-plan" />
          <Mark className="pl-fill" />
        </div>
      </div>
    </div>
  );
}
