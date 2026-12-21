"use client";
import { useRef } from "react";
import type { Content } from "@/content/types";
import { gsap, MOTION_OK, ScrollTrigger, SplitText, useGSAP } from "@/lib/gsap";
import { stage } from "@/lib/stage";

const WEIGHTS = [250, 390, 525, 660, 800];
const FROM = [163, 175, 216]; // haze
const TO = [220, 227, 245]; // ice
const clamp = gsap.utils.clamp(0, 1);

/**
 * The width axis pays for the weight axis: at each weight the word is narrowed until it is exactly
 * as wide as its light cut, so weight can follow the scroll without a single reflow.
 */
function matchWidths(word: HTMLElement) {
  const at = (wght: number, wdth: number) => {
    word.style.fontVariationSettings = `"wght" ${wght}, "wdth" ${wdth}`;
    return word.getBoundingClientRect().width;
  };
  const goal = at(WEIGHTS[0], 100);
  const widths = WEIGHTS.map((wght) => {
    let lo = 62.5;
    let hi = 100;
    for (let i = 0; i < 7; i++) {
      const mid = (lo + hi) / 2;
      if (at(wght, mid) > goal + 0.2) hi = mid;
      else lo = mid;
    }
    return lo;
  });
  word.style.width = `${goal}px`;
  return widths;
}

function paint(word: HTMLElement, widths: number[], t: number) {
  const x = t * (WEIGHTS.length - 1);
  const i = Math.min(WEIGHTS.length - 2, Math.floor(x));
  const axis = (v: number[]) => (v[i] + (v[i + 1] - v[i]) * (x - i)).toFixed(1);
  word.style.fontVariationSettings = `"wght" ${axis(WEIGHTS)}, "wdth" ${axis(widths)}`;
  word.style.color = `rgb(${FROM.map((c, k) => Math.round(c + (TO[k] - c) * t)).join(" ")})`;
}

export function About({ c }: { c: Content }) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const dim = window.matchMedia("(min-width: 768px)").matches ? 0.5 : 0.8;
        ScrollTrigger.create({
          trigger: root.current,
          start: "top bottom",
          end: "bottom top",
          onUpdate: ({ progress }) => {
            stage.drift = progress;
            // Step back while there is text in front of the building.
            stage.dim = dim * Math.min(1, progress * 3.2);
          },
        });

        // Widths are measured per word, so wait for the real font and redo it when lines change.
        let alive = true;
        let split: SplitText | undefined;
        let trigger: ScrollTrigger | undefined;
        document.fonts.ready.then(() => {
          if (!alive) return;
          split = SplitText.create(".statement", {
            type: "words",
            wordsClass: "word",
            autoSplit: true,
            onSplit: (self) => {
              const words = self.words as HTMLElement[];
              const widths = words.map(matchWidths);
              const done = words.map(() => -1);
              const render = ({ progress }: { progress: number }) => {
                // Three words are always in transition, reading order.
                const head = progress * (words.length + 2);
                words.forEach((word, k) => {
                  const t = clamp((head - k) / 3);
                  if (t === done[k]) return;
                  done[k] = t;
                  paint(word, widths[k], t);
                });
              };
              trigger?.kill();
              trigger = ScrollTrigger.create({ trigger: ".statement", start: "top 78%", end: "bottom 42%", onUpdate: render, onRefresh: render });
              render(trigger);
            },
          });
        });
        return () => {
          alive = false;
          trigger?.kill();
          split?.revert();
        };
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="company" className="shell py-[22svh] md:py-[30svh]">
      <h2 className="statement heavy max-w-[21ch]">{c.about.statement}</h2>
      <p className="lead mt-10 max-w-[52ch] text-ice md:mt-14 md:max-w-[44%]">{c.about.body}</p>
    </section>
  );
}
