"use client";

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";

export type PreviewHandle = { reload: () => void; show: (selector: string) => void };

const DESKTOP = 1440;
const MOBILE = 390;

/**
 * The real page in a frame, rendered from the drafts. Desktop is laid out at 1440px and scaled down to fit;
 * mobile is shown at phone width. After a reload it keeps its scroll position; opening a section scrolls to it.
 */
export function Preview({ src, target, ref }: { src: string; target?: string; ref: Ref<PreviewHandle> }) {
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

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const doc = () => {
    try { return frame.current?.contentDocument ?? null; } catch { return null; }
  };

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
      const a = (e.target as Element | null)?.closest?.("a");
      if (a && !a.getAttribute("href")?.startsWith("#")) e.preventDefault();
    }, true);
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

  const width = device === "desktop" ? DESKTOP : MOBILE;
  const scale = device === "desktop" ? Math.min(1, size.w / DESKTOP) : Math.min(1, (size.h - 24) / 844);
  const height = device === "desktop" ? size.h / (scale || 1) : 844;

  return (
    <section className="pv" aria-label="გადახედვა">
      <div className="pv-bar">
        <span className="pv-title"><span className="pv-dot" data-loading={loading ? "" : undefined} />გადახედვა{loading ? " · იტვირთება…" : ""}</span>
        <div className="seg seg-sm" role="group" aria-label="ეკრანი">
          <button type="button" aria-pressed={device === "desktop"} onClick={() => setDevice("desktop")}>კომპიუტერი</button>
          <button type="button" aria-pressed={device === "mobile"} onClick={() => setDevice("mobile")}>მობილური</button>
        </div>
        <a className="pv-open" href={src} target="_blank" rel="noreferrer">ახალ ფანჯარაში ↗</a>
      </div>
      <div ref={box} className="pv-box" data-device={device}>
        {size.w > 0 && (
          <div className="pv-stage" style={{ width: width * scale, height: height * scale }}>
            <iframe
              key={frameKey}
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
