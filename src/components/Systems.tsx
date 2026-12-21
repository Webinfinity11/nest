"use client";
import { useRef } from "react";
import type { Content } from "@/content/types";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { stage } from "@/lib/stage";
import { scrollPage } from "./SmoothScroll";

const clamp = gsap.utils.clamp(0, 1);
const smooth = (t: number) => t * t * (3 - 2 * t);

/** How far the floors part at each step (same order as the list). */
const EXPLODE = [0.2, 0.12, 0.3, 1, 0.15, 0, 0.4];
const LAST = EXPLODE.length - 1;

/** Each step holds still for most of its scroll and changes over in the rest. */
function hold(p: number) {
  const x = p * LAST;
  const i = Math.min(LAST - 1, Math.floor(x));
  return i + smooth(clamp((x - i - 0.3) / 0.4));
}

export function Systems({ c }: { c: Content }) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const section = root.current!;
      const sticky = section.querySelector<HTMLElement>(".sys-sticky")!;
      const list = section.querySelector<HTMLElement>(".sys-list")!;
      const marker = section.querySelector<HTMLElement>(".sys-marker")!;
      const items = gsap.utils.toArray<HTMLElement>(".sys-item", section);
      const names = items.map((el) => el.querySelector<HTMLElement>(".sys-name")!);
      const details = items.map((el) => el.querySelector<HTMLElement>(".sys-detail")!);

      const story = (mode: "wide" | "narrow") => {
        section.dataset.story = mode;
        const wide = mode === "wide";
        let heights: number[] = [];
        let opened: number[] = [];
        let travel = 0;
        let active = -1;

        const measure = () => {
          const view = sticky.offsetHeight;
          if (wide) {
            // Measure with the heavy weight so a name that gains weight can never gain a line.
            names.forEach((n) => Object.assign(n.style, { fontWeight: "800", transition: "none" }));
            heights = names.map((n) => n.offsetHeight);
            names.forEach((n) => Object.assign(n.style, { fontWeight: "", transition: "" }));
            opened = details.map((d) => d.offsetHeight);
            list.style.height = `${heights.reduce((a, b) => a + b, 0) + Math.max(...opened)}px`;
            travel = LAST * view * 0.8;
          } else {
            travel = LAST * list.parentElement!.offsetHeight;
          }
          section.style.setProperty("--travel", `${travel}px`);
        };

        const render = (p: number) => {
          const s = hold(p);
          stage.framing = 1;
          stage.system = s;
          stage.dim = 0;
          const i = Math.min(LAST - 1, Math.floor(s));
          stage.explode = gsap.utils.interpolate(EXPLODE[i], EXPLODE[i + 1], s - i);

          if (wide) {
            let y = 0;
            let mark = 0;
            items.forEach((el, k) => {
              const open = smooth(clamp(1 - Math.abs(s - k)));
              el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
              details[k].style.opacity = String(clamp(open * 2 - 1));
              details[k].style.transform = `translate3d(0, ${((1 - open) * -14).toFixed(2)}px, 0)`;
              mark += open * (y + 12);
              y += heights[k] + open * opened[k];
            });
            marker.style.transform = `translate3d(0, ${mark.toFixed(2)}px, 0)`;
          } else {
            list.style.transform = `translate3d(0, ${(-p * travel).toFixed(2)}px, 0)`;
            items.forEach((el, k) => {
              el.style.opacity = String(clamp(1.5 - Math.abs(p * LAST - k) * 1.7));
            });
          }

          const now = Math.round(s);
          if (now !== active) {
            items[active]?.removeAttribute("data-active");
            items[now].setAttribute("data-active", "");
            active = now;
          }
        };

        measure();
        render(0);
        stage.framing = 0;
        stage.system = -1;
        stage.explode = 0;

        // The building walks over from the hero while the title passes.
        ScrollTrigger.create({
          trigger: section,
          start: "top 85%",
          endTrigger: sticky,
          end: "top top",
          onUpdate: ({ progress, isActive }) => {
            if (!isActive && progress === 1) return;
            stage.framing = progress;
            stage.explode = EXPLODE[0] * smooth(clamp(progress * 2 - 1));
            stage.system = progress === 0 ? -1 : 0;
            stage.dim = wide ? 0.5 * (1 - progress) : 0.8 * (1 - smooth(clamp(progress * 3 - 2)));
          },
        });

        const run = ScrollTrigger.create({
          trigger: sticky,
          start: "top top",
          end: () => `+=${travel}`,
          onRefreshInit: measure,
          onRefresh: (self) => self.isActive && render(self.progress),
          onUpdate: (self) => render(self.progress),
        });

        // Daylight has covered the canvas: stop drawing until somebody comes back.
        ScrollTrigger.create({
          trigger: section,
          start: "top bottom",
          end: "bottom top",
          onLeave: () => {
            stage.visible = false;
          },
          onEnterBack: () => {
            stage.visible = true;
            render(1);
          },
        });

        // The index works as an index: a click, or Enter on the focused name, goes to that step.
        const jump = (e: Event) => {
          const k = names.findIndex((n) => n.contains(e.target as Node));
          if (k < 0) return;
          e.preventDefault();
          scrollPage(run.start + (travel * k) / LAST + 1);
        };
        list.addEventListener("click", jump);

        return () => {
          list.removeEventListener("click", jump);
          delete section.dataset.story;
          section.style.removeProperty("--travel");
          [list, marker, ...items, ...details].forEach((el) => el.removeAttribute("style"));
          items.forEach((el) => el.removeAttribute("data-active"));
        };
      };

      const mm = gsap.matchMedia();
      mm.add(`${MOTION_OK} and (min-width: 768px) and (min-height: 640px)`, () => story("wide"));
      mm.add(`${MOTION_OK} and (max-width: 767.98px) and (min-height: 600px)`, () => story("narrow"));
    },
    { scope: root },
  );

  return (
    <section ref={root} id="systems" className="relative">
      <div className="shell pt-[16svh] pb-10 md:pb-0">
        <h2 className="title heavy md:max-w-[44%]">{c.systems.title}</h2>
      </div>
      <div className="sys-track">
        <div className="sys-sticky">
          <div className="sys-panel shell">
            <span aria-hidden className="sys-marker" />
            <ul className="sys-list md:w-[44%]">
              {c.systems.list.map((system) => (
                <li key={system.id} id={`system-${system.id}`} className="sys-item">
                  <h3 className="sys-name heavy">
                    <a href={`#system-${system.id}`}>{system.name}</a>
                  </h3>
                  <div className="sys-detail">
                    <p className="lead pt-1 text-ice">{system.body}</p>
                    <ul className="grid gap-x-6 gap-y-1.5 pt-4 pb-6 text-haze lg:grid-cols-2">
                      {system.items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
