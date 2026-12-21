"use client";
import { useEffect } from "react";
import Lenis from "lenis";
import { gsap, MOTION_OK, ScrollTrigger } from "@/lib/gsap";
import { SCROLL_LOCK, SCROLL_UNLOCK } from "@/lib/stage";

let lenis: Lenis | null = null;

/** Scroll to an element or a document offset, smooth when smooth scrolling is on. */
export function scrollPage(to: HTMLElement | number, onComplete?: () => void) {
  if (lenis) {
    lenis.scrollTo(to, { force: true, duration: 1.3, easing: (t) => 1 - Math.pow(1 - t, 4), onComplete });
    return;
  }
  if (typeof to === "number") window.scrollTo(0, to);
  else to.scrollIntoView();
  onComplete?.();
}

export function SmoothScroll() {
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      const l = new Lenis({ autoRaf: false, lerp: 0.11 });
      lenis = l;
      if ("intro" in document.documentElement.dataset) l.stop();
      l.on("scroll", ScrollTrigger.update);
      const raf = (time: number) => l.raf(time * 1000);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);
      return () => {
        gsap.ticker.remove(raf);
        gsap.ticker.lagSmoothing(500, 33);
        l.destroy();
        lenis = null;
      };
    });

    const lock = () => {
      lenis?.stop();
      document.documentElement.style.overflow = "hidden";
    };
    const unlock = () => {
      document.documentElement.style.overflow = "";
      lenis?.start();
    };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element).closest?.<HTMLAnchorElement>('a[href^="#"]');
      const id = link?.getAttribute("href")?.slice(1);
      const target = id ? document.getElementById(id) : null;
      if (!target) return;
      e.preventDefault();
      history.pushState(null, "", `#${id}`);
      scrollPage(id === "top" ? 0 : target);
      // Keyboard and screen reader focus travels with the view, as it does with a native anchor.
      if (!target.matches("a, button, input, [tabindex]")) target.tabIndex = -1;
      target.focus({ preventScroll: true });
    };

    window.addEventListener(SCROLL_LOCK, lock);
    window.addEventListener(SCROLL_UNLOCK, unlock);
    document.addEventListener("click", onClick);
    let alive = true;
    document.fonts.ready.then(() => alive && ScrollTrigger.refresh());
    return () => {
      alive = false;
      window.removeEventListener(SCROLL_LOCK, lock);
      window.removeEventListener(SCROLL_UNLOCK, unlock);
      document.removeEventListener("click", onClick);
      mm.revert();
    };
  }, []);

  return null;
}
