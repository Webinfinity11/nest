import * as THREE from "three";
import { stage, SYSTEM_ORDER } from "@/lib/stage";
import { uniforms, KEY_DIR } from "./building";
import { PLAN } from "./plan";

/**
 * A pose is written the way a photographer would set it: where to stand (az, el), what to look at,
 * how many world units fill the viewport height, and where on screen the subject sits (lens shift,
 * so the perspective stays architectural wherever the building is placed).
 */
type Pose = { az: number; el: number; x: number; y: number; z: number; span: number; sx: number; sy: number };
const KEYS = ["az", "el", "x", "y", "z", "span", "sx", "sy"] as const;

const FOV = 24;
const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

function mix(a: Pose, b: Pose, t: number, out: Pose) {
  for (const k of KEYS) out[k] = k === "span" ? Math.exp(THREE.MathUtils.lerp(Math.log(a.span), Math.log(b.span), t)) : THREE.MathUtils.lerp(a[k], b[k], t);
  return out;
}

type Frame = Omit<Pose, "sx" | "sy">;
/** One viewpoint per system, aimed at the part it lights. Same order as SYSTEM_ORDER. */
const SYSTEMS: Frame[] = [
  { az: -34, el: 14, x: 0, y: 12.5, z: 0, span: 33 }, // bms: the whole tower
  { az: -22, el: 13, x: -1.4, y: 2.6, z: 2, span: 11.5 }, // automation: podium hall
  { az: -7, el: 31, x: 0.4, y: 12.5, z: 0, span: 30 }, // scada: into the courtyard
  { az: 36, el: 21, x: 0, y: 10.5, z: 0, span: 21 }, // energy: floors wide apart
  { az: 22, el: 42, x: 0, y: 19, z: 0, span: 24 }, // solar: over the roofs
  { az: 58, el: 15, x: 3.9, y: 2.1, z: 5.4, span: 9.5 }, // ev: street level
  { az: -42, el: 18, x: 0, y: 12, z: 0, span: 34 }, // lowvoltage
];

const a: Pose = { az: 0, el: 90, x: 0, y: 0, z: 0, span: 30, sx: 0, sy: 0 };
const hero: Pose = { ...a };
const systems: Pose = { ...a };
const contact: Pose = { ...a };
const plan: Pose = { ...a };
const target: Pose = { ...a };
const view: Pose = { ...a };

/** Damped copies of the stage numbers: scroll writes, the building follows with a little mass. */
const live = { explode: 0, system: -1, framing: 0, lit: 0, drift: 0, time: 0 };
export const weights = uniforms.uW.value;

function frames(w: number, h: number) {
  const narrow = w < 768;
  const aspect = w / h;
  // Wide layouts give the building the right-hand side; a squarer window needs a smaller building.
  const fit = narrow ? 1 : clamp(1.5 / aspect, 1, 2.2);

  Object.assign(hero, narrow ? { az: -30, el: 9, x: 0, y: 10.5, z: 0, span: 30, sx: 0.3, sy: 0.6 } : { az: -32, el: 8, x: 0, y: 8.6, z: 0, span: 18.5 * fit, sx: aspect < 1 ? 0.64 : 0.46, sy: -0.02 });
  hero.az += live.drift * 34;
  hero.y += live.drift * (narrow ? 2 : 4);
  hero.sx += live.drift * 0.16;
  hero.span *= 1 + live.drift * 0.12;

  const s = clamp(live.system, 0, SYSTEMS.length - 1);
  const i = Math.min(SYSTEMS.length - 2, Math.floor(s));
  const f1 = SYSTEMS[i];
  const f2 = SYSTEMS[i + 1];
  // Narrow: the building lives in the top 45% of the screen, so the same view needs a longer lens.
  const place = narrow ? { sx: 0, sy: 0.5, k: 2.25 } : { sx: 0.42, sy: -0.02, k: fit };
  mix({ ...f1, sx: place.sx, sy: place.sy }, { ...f2, sx: place.sx, sy: place.sy }, s - i, systems);
  systems.span *= place.k;

  Object.assign(contact, narrow ? { az: -28, el: 13, x: 0, y: 11, z: 0, span: 52, sx: 0.42, sy: 0.3 } : { az: -30, el: 11, x: 0, y: 10.2, z: 0, span: 25 * fit, sx: 0.56, sy: 0 });

  const p = stage.plan.size ? stage.plan : { x: w / 2, y: h / 2, size: Math.min(w, h) * 0.34 };
  plan.span = (PLAN * h) / p.size;
  plan.sx = (2 * p.x) / w - 1;
  plan.sy = 1 - (2 * p.y) / h;
}

const key = new THREE.Vector3();

/** Reads the stage, writes uniforms and camera. Returns true while the shadow map must be redrawn. */
export function update(camera: THREE.PerspectiveCamera, w: number, h: number, dt: number, still: boolean) {
  const k = still ? 1 : 1 - Math.exp(-dt * 5.5);
  const was = [uniforms.uRise.value, live.explode, weights[1]];
  live.explode += (stage.explode - live.explode) * k;
  live.system += (stage.system - live.system) * k;
  live.framing += (stage.framing - live.framing) * k;
  live.drift += (stage.drift - live.drift) * k;
  live.lit += (stage.lit - live.lit) * (still ? 1 : 1 - Math.exp(-dt * 2.2));
  if (!still) live.time += dt;

  const rise = clamp(stage.rise);
  uniforms.uRise.value = rise;
  uniforms.uExplode.value = live.explode;
  uniforms.uLit.value = live.lit;
  uniforms.uTime.value = live.time;
  uniforms.uFlat.value = 1 - smooth(clamp(rise / 0.3));
  uniforms.uProps.value = smooth(clamp((rise - 0.75) / 0.25));
  let focus = 0;
  for (let i = 0; i < SYSTEM_ORDER.length; i++) {
    weights[i] = smooth(clamp(1 - Math.abs(live.system - i))) * clamp(live.framing > 1 ? 2 - live.framing : live.framing);
    if (i > 0) focus = Math.max(focus, weights[i]);
  }
  // Dusk: a fifth of the rooms are lit, and fewer while another system has the light.
  uniforms.uAmbient.value = smooth(clamp((rise - 0.45) / 0.55)) * (0.24 - 0.2 * focus);

  frames(w, h);
  const f = clamp(live.framing, 0, 2);
  if (f <= 1) mix(hero, systems, smooth(f), target);
  else mix(systems, contact, smooth(f - 1), target);
  const c = smooth(rise);
  mix(plan, target, c, view);

  const az = THREE.MathUtils.degToRad(view.az);
  const el = THREE.MathUtils.degToRad(view.el);
  const dist = view.span / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
  camera.fov = FOV;
  camera.aspect = w / h;
  camera.near = Math.max(1, dist - 45);
  camera.far = dist + 60;
  camera.position.set(view.x + dist * Math.sin(az) * Math.cos(el), view.y + dist * Math.sin(el), view.z + dist * Math.cos(az) * Math.cos(el));
  camera.rotation.set(-el, az, 0, "YXZ");
  camera.updateProjectionMatrix();
  camera.projectionMatrix.elements[8] = -view.sx;
  camera.projectionMatrix.elements[9] = -view.sy;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  camera.updateMatrixWorld();
  uniforms.uKeyView.value.copy(key.copy(KEY_DIR).transformDirection(camera.matrixWorldInverse));

  return was[0] !== rise || Math.abs(was[1] - live.explode) > 1e-4 || Math.abs(was[2] - weights[1]) > 1e-4;
}
