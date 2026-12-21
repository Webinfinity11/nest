"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { gsap } from "@/lib/gsap";
import { stage, STAGE_LOADED, STAGE_READY } from "@/lib/stage";
import { Mark } from "./Mark";

const load = () =>
  import("./Scene").then((m) => {
    window.dispatchEvent(new Event(STAGE_LOADED));
    return m;
  });
const Scene = dynamic(load, { ssr: false });

function hasWebGL() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

export function Stage() {
  const wrap = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);

  const fail = useCallback(() => {
    stage.failed = true;
    stage.ready = false;
    document.documentElement.dataset.stage = "failed";
    setOn(false);
    window.dispatchEvent(new Event(STAGE_READY)); // nobody should keep waiting for it
  }, []);

  // three.js starts downloading only after the first paint.
  useEffect(() => {
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => (hasWebGL() ? setOn(true) : fail()));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, [fail]);

  // stage.visible and stage.dim are plain numbers; opacity follows them outside React.
  useEffect(() => {
    let last = -1;
    const sync = () => {
      const next = stage.ready && stage.visible ? Math.round((1 - stage.dim) * 100) / 100 : 0;
      if (next === last || !wrap.current) return;
      last = next;
      wrap.current.style.opacity = String(next);
    };
    gsap.ticker.add(sync);
    return () => gsap.ticker.remove(sync);
  }, []);

  return (
    <>
      <Mark className="stage-poster" />
      <div ref={wrap} aria-hidden className="stage-canvas" data-stage>
        {on && <Scene onLost={fail} />}
      </div>
    </>
  );
}
