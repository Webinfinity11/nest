"use client";

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import type { Section } from "../pages";

export type PreviewHandle = { reload: () => void; show: (selector: string) => void };

const DESKTOP = 1440;
const MOBILE = 390;

/**
 * The real page in a frame, rendered from the drafts. Desktop is laid out at 1440px and scaled down to fit;
 * mobile is shown at phone width. After a reload it keeps its scroll position; opening a section scrolls to it.
 */
/** What the pointer is over in pick mode: a section, and maybe one item of its list. */
type Hit = { section: Section; el: HTMLElement; item?: number; itemEl?: HTMLElement };

/** The innermost section under the pointer (sections can nest, e.g. a logo strip inside the about page). */
function hitTest(target: Element, sections: Section[], d: Document): Hit | null {
  let best: Hit | null = null;
  for (const section of sections) {
    if (!section.target) continue;
    const el = target.closest<HTMLElement>(section.target);
    if (!el || (best && !best.el.contains(el))) continue;
    best = { section, el };
    if (section.pick) {
      const itemEl = target.closest<HTMLElement>(section.pick.selector);
      if (itemEl && el.contains(itemEl)) {
        const index = section.pick.by === "index"
          ? Number(itemEl.dataset.index)
          : Array.from(d.querySelectorAll(section.pick.selector)).indexOf(itemEl);
        if (Number.isInteger(index) && index >= 0) best = { section, el, item: index, itemEl };
      }
    }
  }
  return best;
}

const PICK_CSS = `
html[data-nest-pick], html[data-nest-pick] * { cursor: crosshair !important; }
#nest-pick-box { position: fixed; z-index: 2147483647; pointer-events: none; display: none;
  outline: 3px solid #ffb85c; outline-offset: -3px; background: rgb(255 184 92 / 0.10); transition: all 90ms ease-out; }
#nest-pick-box span { position: absolute; top: 6px; left: 6px; max-width: calc(100% - 12px); padding: 6px 12px;
  font: 700 14px/1.3 "Noto Sans Georgian", system-ui, sans-serif; color: #0e1430; background: #ffb85c; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  box-shadow: 0 6px 18px -6px rgb(14 20 48 / 0.5); }
`;

export function Preview({ src, target, ref, sections, onPick }: {
  src: string; target?: string; ref: Ref<PreviewHandle>; sections: Section[]; onPick: (section: string, item?: number) => void;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [size, setSize] = useState({ w: 0, h: 0 });
  const frameKey = `${src}-${device}`;
  const [loadedKey, setLoadedKey] = useState("");
  const [reloading, setReloading] = useState(false);
  const loading = reloading || loadedKey !== frameKey;
  const keepScroll = useRef<number | null>(null);
  const pendingShow = useRef<string | undefined>(undefined);
  const doc = () => {
    try { return frame.current?.contentDocument ?? null; } catch { return null; }
  };

  // Pick mode: the pointer becomes a selector; hovering outlines a section, clicking opens its editor.
  const [picking, setPicking] = useState(false);
  const pickingRef = useRef(false);
  const live = useRef({ sections, onPick });
  useEffect(() => { live.current = { sections, onPick }; });

  function setPick(on: boolean) {
    pickingRef.current = on;
    setPicking(on);
    const d = doc();
    if (!d) return;
    if (on) d.documentElement.setAttribute("data-nest-pick", "");
    else {
      d.documentElement.removeAttribute("data-nest-pick");
      const box = d.getElementById("nest-pick-box");
      if (box) box.style.display = "none";
    }
  }

  useEffect(() => {
    if (!picking) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setPick(false); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picking]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  function scrollTo(selector: string, smooth: boolean) {
    const d = doc();
    const el = d?.querySelector<HTMLElement>(selector);
    if (!d || !el) return;
    const top = el.getBoundingClientRect().top + (d.defaultView?.scrollY ?? 0) - (selector === ".site-header" ? 0 : 60);
    d.defaultView?.scrollTo({ top: Math.max(0, top), behavior: smooth ? "smooth" : "instant" });
    // A short lamp-coloured outline shows which part of the page the open section is.
    el.style.transition = "outline-color 600ms ease";
    el.style.outline = "4px solid #ffb85c";
    el.style.outlineOffset = "-4px";
    setTimeout(() => { el.style.outlineColor = "transparent"; }, 1400);
    setTimeout(() => { el.style.outline = ""; el.style.outlineOffset = ""; el.style.transition = ""; }, 2100);
  }

  useImperativeHandle(ref, () => ({
    reload() {
      const w = frame.current?.contentWindow;
      if (!w) return;
      keepScroll.current = w.scrollY;
      setReloading(true);
      w.location.reload();
    },
    show(selector) {
      if (loading) pendingShow.current = selector;
      else scrollTo(selector, true);
    },
  }));

  function onLoad() {
    const d = doc();
    const fresh = loadedKey !== frameKey;
    setLoadedKey(frameKey);
    setReloading(false);
    if (!d) return;
    // Links in the preview would leave the drafts for the live site; only in-page anchors work.
    d.addEventListener("click", (e) => {
      if (pickingRef.current) {
        e.preventDefault();
        e.stopPropagation();
        const hit = e.target instanceof d.defaultView!.Element ? hitTest(e.target, live.current.sections, d) : null;
        if (hit) live.current.onPick(hit.section.id, hit.item);
        return;
      }
      const a = (e.target as Element | null)?.closest?.("a");
      if (a && !a.getAttribute("href")?.startsWith("#")) e.preventDefault();
    }, true);
    // Pick mode overlay: a lamp outline with the name of what a click would open.
    const style = d.createElement("style");
    style.textContent = PICK_CSS;
    d.head.appendChild(style);
    const box = d.createElement("div");
    box.id = "nest-pick-box";
    box.appendChild(d.createElement("span"));
    d.body.appendChild(box);
    let last: Element | null = null;
    const paint = () => {
      if (!pickingRef.current || !last) { box.style.display = "none"; return; }
      const hit = hitTest(last, live.current.sections, d);
      if (!hit) { box.style.display = "none"; return; }
      const r = (hit.itemEl ?? hit.el).getBoundingClientRect();
      const vh = d.defaultView!.innerHeight;
      Object.assign(box.style, { display: "block", left: `${r.left}px`, top: `${Math.max(0, r.top)}px`, width: `${r.width}px`, height: `${Math.min(r.bottom, vh) - Math.max(0, r.top)}px` });
      box.firstElementChild!.textContent = `${hit.section.title}${hit.item !== undefined ? ` · ${hit.item + 1}` : ""} — დააჭირეთ შესაცვლელად`;
    };
    d.addEventListener("mousemove", (e) => { last = e.target as Element; paint(); }, true);
    d.addEventListener("scroll", paint, true);
    d.addEventListener("mouseleave", () => { last = null; paint(); });
    d.addEventListener("keydown", (e) => { if (e.key === "Escape") setPick(false); });
    if (pickingRef.current) d.documentElement.setAttribute("data-nest-pick", "");
    // A new page, language or device opens at the section being edited; a reload after an edit stays where it was.
    const show = pendingShow.current ?? (fresh ? target : undefined);
    if (keepScroll.current !== null && !fresh) {
      d.defaultView?.scrollTo({ top: keepScroll.current, behavior: "instant" });
      keepScroll.current = null;
    } else if (show) {
      setTimeout(() => scrollTo(show, false), 150);
    }
    keepScroll.current = null;
    pendingShow.current = undefined;
  }

  // On a phone the frame simply fills the panel at its own width: that is the phone layout, at full size.
  const narrow = size.w > 0 && size.w < 600;
  const width = narrow ? size.w : device === "desktop" ? DESKTOP : MOBILE;
  const scale = narrow ? 1 : device === "desktop" ? Math.min(1, size.w / DESKTOP) : Math.min(1, (size.h - 24) / 844);
  const height = narrow ? size.h : device === "desktop" ? size.h / (scale || 1) : 844;

  return (
    <section className="pv" aria-label="გადახედვა">
      <div className="pv-bar">
        <span className="pv-title"><span className="pv-dot" data-loading={loading ? "" : undefined} />გადახედვა{loading ? " · იტვირთება…" : ""}</span>
        <button type="button" className="pv-pick" aria-pressed={picking} onClick={() => setPick(!picking)}
          title="ჩართეთ და დააჭირეთ საიტის ნებისმიერ ნაწილს: გაიხსნება მისი რედაქტორი">
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden><path d="M5 3l14 7-6 2-2 6z" fill="currentColor" /></svg>
          {picking ? "არჩევა ჩართულია" : "არჩევა საიტზე"}
        </button>
        <div className="seg seg-sm" role="group" aria-label="ეკრანი">
          <button type="button" aria-pressed={device === "desktop"} onClick={() => setDevice("desktop")}>კომპიუტერი</button>
          <button type="button" aria-pressed={device === "mobile"} onClick={() => setDevice("mobile")}>მობილური</button>
        </div>
        <a className="pv-open" href={src} target="_blank" rel="noreferrer">ახალ ფანჯარაში ↗</a>
      </div>
      {picking && <p className="pv-hint">დააჭირეთ საიტის ნებისმიერ ნაწილს და გაიხსნება მისი რედაქტორი.</p>}
      <div ref={box} className="pv-box" data-device={narrow ? "phone" : device}>
        {size.w > 0 && (
          <div className="pv-stage" style={{ width: width * scale, height: height * scale }}>
            <iframe
              key={`${frameKey}${narrow ? "-n" : ""}`}
              ref={frame}
              src={src}
              title="საიტის გადახედვა"
              onLoad={onLoad}
              style={{ width, height, transform: `scale(${scale})` }}
            />
          </div>
        )}
      </div>
    </section>
  );
}
