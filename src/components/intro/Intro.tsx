"use client";
import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

/**
 * The building is a Cycles render (tools/intro/build.py) whose first frame, seen from directly above, is the flat mark.
 * These numbers are the render camera's: the page shows through the courtyard exactly where the courtyard is.
 */
const PORTRAIT = { src: "/intro/building-portrait.mp4", aspect: 1 / 2, mark: 0.2 };
const LANDSCAPE = { src: "/intro/building.mp4", aspect: 1.6, mark: 0.36 };
const MARK = 157.68;
const FALL = { start: 3.35, duration: 1.6 };
/** From this moment the camera is straight overhead and the courtyard is a plain rectangle on screen. */
const RISE = 4.3;
const OVERHEAD = 3.93;
const COURT = { x: 30.7, y: 33.6, down: 3.16 };
const LOAD_CAP = 9000;
const RATE = 1.2;

const fallDistance = (t: number) => {
  const p = gsap.utils.clamp(0, 1, (t - FALL.start) / FALL.duration);
  return 700 * (22 / 700) ** (p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2);
};

async function download(src: string, signal: AbortSignal, onProgress: (p: number) => void) {
  const res = await fetch(src, { signal });
  if (!res.ok || !res.body) throw new Error(String(res.status));
  const total = Number(res.headers.get("content-length")) || 0;
  const chunks: BlobPart[] = [];
  let got = 0;
  for (const reader = res.body.getReader(); ; ) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    got += value.length;
    if (total) onProgress(Math.min(1, got / total));
  }
  return URL.createObjectURL(new Blob(chunks, { type: "video/mp4" }));
}

export function Intro({ label, motto }: { label: string; motto: [string, string] }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP((_, contextSafe) => {
    const html = document.documentElement;
    if (!("intro" in html.dataset)) return;
    const el = root.current!;
    const $ = <T extends Element>(s: string) => el.querySelector<T>(s)!;
    const video = $<HTMLVideoElement>("video");
    const count = $<HTMLElement>(".intro-count");
    const hero = [...document.querySelectorAll<HTMLElement>("[data-hero]")];
    const house = document.querySelector<HTMLElement>(".hero-art");
    const format = matchMedia("(orientation: portrait)").matches ? PORTRAIT : LANDSCAPE;
    const abort = new AbortController();
    const progress = { n: 0 };
    let url = "";
    let over = false;
    let lastN = -1;
    let rollTl: gsap.core.Timeline | null = null;
    let film: gsap.core.Timeline | null = null;

    const releaseVideo = () => {
      video.pause();
      if (video.hasAttribute("src")) {
        video.removeAttribute("src");
        video.load();
      }
      if (url) {
        URL.revokeObjectURL(url);
        url = "";
      }
    };

    const paint = () => {
      const n = Math.round(progress.n);
      if (n === lastN) return;
      lastN = n;
      count.textContent = String(n);
      count.style.fontWeight = String(100 + n * 7);
      el.setAttribute("aria-valuenow", String(n));
    };

    gsap.set(hero, { opacity: 0 });
    // Start just below the bottom edge of the screen, wherever the layout puts the house.
    if (house) gsap.set(house, { y: innerHeight - house.getBoundingClientRect().top });
    // Once the page is on screen the house rises into it from below. It runs on its own clock: it outlasts the film.
    let risen = false;
    const rise = contextSafe!(() => {
      if (risen || !house) return;
      risen = true;
      gsap.to(house, { y: 0, duration: 1.4, ease: "power3.out", clearProps: "transform" });
    });

    const finish = contextSafe!((fade = false) => {
      if (over) return;
      over = true;
      cleanup();
      if (fade) {
        gsap.set(hero, { clearProps: "opacity,transform" });
        rise();
        gsap.to(el, {
          opacity: 0,
          duration: document.hidden ? 0 : 0.35,
          onComplete: () => {
            delete html.dataset.intro;
            releaseVideo();
          },
        });
      } else {
        // Even an identity transform left on the fixed header would trap the full-screen mobile menu inside it.
        gsap.set(hero, { clearProps: "transform" });
        delete html.dataset.intro;
        releaseVideo();
      }
    });

    // Everything that happens over the film is a paused timeline that follows the film's own clock.
    const openFilm = contextSafe!(() => {
      film = gsap
        .timeline({ paused: true })
        .to(progress, { n: 100, duration: 2.6, ease: "power1.inOut" }, 0)
        .to([count, $(".intro-motto")], { opacity: 0, duration: 0.35 }, 3)
        .set($(".intro-ground"), { opacity: 0 }, OVERHEAD)
        .fromTo(hero, { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 0.8, ease: "expo.out", stagger: 0.05, clearProps: "transform" }, 4.1);
    });

    const follow = () => {
      if (over || !film) {
        gsap.ticker.remove(follow);
        return;
      }
      const t = video.ended ? film.duration() : video.currentTime;
      film.time(t);
      paint();
      if (t >= RISE) rise();
      if (t > OVERHEAD) {
        // Cut the courtyard out of the picture: the page is what lies on its ground.
        const [w, h] = [innerWidth, innerHeight];
        const unit = (format.mark * Math.max(h, w / format.aspect)) / MARK;
        const s = (unit * 700) / fallDistance(t);
        const [x, y, dx, dy] = [w / 2, h / 2 + COURT.down * unit, COURT.x * s * 0.95, COURT.y * s * 0.95];
        video.style.clipPath = `path(evenodd, "M0 0H${w}V${h}H0Z M${x - dx} ${y - dy}H${x + dx}V${y + dy}H${x - dx}Z")`;
      }
      if (t >= film.duration() - 0.01) finish();
    };

    // The outline and the counter share one clock that starts at zero once the script is running. It advances by
    // frames actually shown, so a busy first second cannot swallow the beginning, and never runs ahead of the download.
    const sketch = gsap
      .timeline({ paused: true, onUpdate: paint })
      .to(progress, { n: 30, duration: 1.6, ease: "none" }, 0)
      .to(".intro-outline path", { strokeDashoffset: 0, duration: 1.4, ease: "sine.inOut", stagger: 0.1 }, 0);
    let received = 0;
    let drawn = () => {};
    const sketched = new Promise<void>((resolve) => (drawn = resolve));
    const advance = (_time: number, delta: number) => {
      const end = sketch.duration();
      sketch.time(Math.min(sketch.time() + Math.min(delta, 34) / 1000, received * end));
      if (sketch.time() < end) return;
      gsap.ticker.remove(advance);
      drawn();
    };
    gsap.ticker.add(advance);

    const roll = contextSafe!(() => {
      if (over) return;
      const start = 0.85; // the mark has docked
      rollTl = gsap
        .timeline({ onUpdate: paint })
        .to(progress, { n: 45, duration: start, ease: "none" }, 0)
        // The three pieces dock into the outline along the mark's own cuts.
        .fromTo(".intro-mark [data-from='nw']", { x: -120, y: -84, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: 0.7, ease: "expo.out" }, 0)
        .fromTo(".intro-mark [data-from='ne']", { x: 120, y: -84, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: 0.7, ease: "expo.out" }, 0.08)
        .fromTo(".intro-mark [data-from='sw']", { x: -120, y: 84, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: 0.7, ease: "expo.out" }, 0.14)
        // Frame one of the film is the same mark, as a roof.
        .call(() => {
          if (over) return;
          openFilm();
          video.playbackRate = RATE;
          video.play().then(
            () => {
              if (over) {
                releaseVideo();
                return;
              }
              gsap.ticker.add(follow);
            },
            () => finish(true),
          );
        }, undefined, start)
        .to(video, { opacity: 1, duration: 0.25, ease: "none" }, start)
        .set(".intro-plan", { opacity: 0 }, start + 0.3);
    });

    const loaded = new Promise<void>((resolve, reject) => {
      download(format.src, abort.signal, (p) => {
        received = p;
      }).then((u) => {
        if (over) {
          URL.revokeObjectURL(u);
          return;
        }
        url = u;
        received = 1;
        video.src = u;
        video.load();
        video.addEventListener("canplaythrough", () => resolve(), { once: true });
        video.addEventListener("error", reject, { once: true });
      }, reject);
    });
    Promise.all([loaded, sketched, document.fonts.ready]).then(roll, () => finish(true));

    const cap = setTimeout(() => (video.readyState < 4 || document.hidden) && finish(true), LOAD_CAP);
    // Timers still run where frames do not (background tab): never leave the page covered.
    const last = setTimeout(() => finish(true), LOAD_CAP * 2);
    const skip = () => finish(true);
    addEventListener("pointerdown", skip);
    addEventListener("keydown", skip);

    const cleanup = () => {
      abort.abort();
      rollTl?.kill();
      rollTl = null;
      film?.kill();
      film = null;
      gsap.ticker.remove(advance);
      gsap.ticker.remove(follow);
      clearTimeout(cap);
      clearTimeout(last);
      removeEventListener("pointerdown", skip);
      removeEventListener("keydown", skip);
    };
    return () => {
      over = true;
      cleanup();
      releaseVideo();
      delete html.dataset.intro;
    };
  }, { scope: root });

  const pieces = [
    ["nw", "M109.605 0L0 0L0 78.961L48.074 112.609L48.074 48.398L109.605 48.098L109.605 91.586L157.68 57.934L157.68 48.074C157.68 21.523 136.156 0 109.605 0Z"],
    ["ne", "M157.68 71.516L109.605 105.168L109.605 157.68L157.68 157.68Z"],
    ["sw", "M98.07 157.68L0 157.68L0 115.68L98.07 115.68Z"],
  ];

  return (
    <div ref={root} className="intro" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}>
      <div className="intro-ground" />
      <svg className="intro-plan" viewBox="0 0 157.68 157.68" aria-hidden>
        <g className="intro-outline">{pieces.map(([from, d]) => <path key={from} pathLength={1000} d={d} />)}</g>
        <g className="intro-mark">{pieces.map(([from, d]) => <path key={from} data-from={from} d={d} />)}</g>
      </svg>
      <video muted playsInline preload="none" aria-hidden tabIndex={-1} />
      <p className="intro-count" aria-hidden>0</p>
      <p className="intro-motto"><span className="heavy">{motto[0]}</span><br /><span className="light">{motto[1]}</span></p>
    </div>
  );
}
