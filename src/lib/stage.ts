import type { SystemId } from "@/content/types";

/**
 * The one bridge between the DOM and the 3D building.
 * GSAP writes these numbers, the render loop reads them. Never put them in React state.
 */
export const stage = {
  /** 0 = plan view: the building seen from directly above IS the flat logo mark. 1 = standing tower. */
  rise: 0,
  /** 0 = closed tower, 1 = floors pulled apart to show the systems. */
  explode: 0,
  /** Continuous position in SYSTEM_ORDER; -1 = no system lit. */
  system: -1,
  /** 0 = hero framing (building right of the copy), 1 = systems framing, 2 = contact framing (the building returns). Continuous. */
  framing: 0,
  /** 0..1: every window lit regardless of `system` (contact). */
  lit: 0,
  /** Canvas opacity is DOM-side; the loop stops rendering when false. */
  visible: true,
  /** Set by the canvas once its first frame is on screen. */
  ready: false,
  /** 0..1: the slow turn of the hero framing while About scrolls past. */
  drift: 0,
  /** 0..1: how far the building recedes behind text (DOM-side canvas opacity). */
  dim: 0,
  /** Screen rect of the flat mark in CSS px (centre and side). The plan view (rise 0) is framed onto exactly this. */
  plan: { x: 0, y: 0, size: 0 },
  /** True once INTRO_DONE has fired, for listeners that mount late. */
  introDone: false,
  /** WebGL is missing or was lost: the static mark stands in for the building. */
  failed: false,
};

export const SYSTEM_ORDER: SystemId[] = ["bms", "automation", "scada", "energy", "solar", "ev", "lowvoltage"];

/** Fired on window when stage.ready flips, and when the preloader hands over to the hero. */
export const STAGE_READY = "nest:stage-ready";
export const INTRO_DONE = "nest:intro-done";
/** Fired on window when the 3D chunk has been downloaded (real preloader progress). */
export const STAGE_LOADED = "nest:stage-loaded";

/** Dispatch on window to freeze / release page scroll (preloader, mobile menu). */
export const SCROLL_LOCK = "nest:scroll-lock";
export const SCROLL_UNLOCK = "nest:scroll-unlock";
