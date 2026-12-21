"use client";

import { useEffect } from "react";

/** Marks the page as scrolled, so the header can gather into its floating pills. */
export function ScrollState() {
  useEffect(() => {
    const html = document.documentElement;
    let scrolled = scrollY > 8;
    html.toggleAttribute("data-scrolled", scrolled);
    const update = () => {
      const next = scrollY > 8;
      if (next === scrolled) return;
      scrolled = next;
      html.toggleAttribute("data-scrolled", scrolled);
    };
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, []);
  return null;
}
