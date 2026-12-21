import * as THREE from "three";

/** The three sub-paths of public/brand/mark-blue.svg. Shared by the SVG preloader and the 3D plan. */
export const MARK_SIZE = 157.68;

/** World units across the plan (the mark's viewBox becomes a 10 x 10 footprint). */
export const PLAN = 10;
const S = PLAN / MARK_SIZE;
const HALF = MARK_SIZE / 2;

export const toWorld = (px: number, py: number): [number, number] => [(px - HALF) * S, (py - HALF) * S];

export const PITCH = 0.86;
export const SLAB = 0.12;
export const BODY = PITCH - SLAB;

export type Piece = { id: number; floors: number; shape: THREE.Shape; outline: THREE.Vector2[] };

/** Shapes live in (x, -z) so that extruding along +z and tipping by -90deg stands them up. */
function shape(draw: (s: THREE.Shape, p: (x: number, y: number) => [number, number]) => void) {
  const s = new THREE.Shape();
  draw(s, (x, y) => {
    const [wx, wz] = toWorld(x, y);
    return [wx, -wz];
  });
  return s;
}

const arch = shape((s, p) => {
  s.moveTo(...p(109.605, 0));
  s.lineTo(...p(0, 0));
  s.lineTo(...p(0, 78.961));
  s.lineTo(...p(48.074, 112.609));
  s.lineTo(...p(48.074, 48.398));
  s.lineTo(...p(109.605, 48.098));
  s.lineTo(...p(109.605, 91.586));
  s.lineTo(...p(157.68, 57.934));
  s.lineTo(...p(157.68, 48.074));
  s.bezierCurveTo(...p(157.68, 21.523), ...p(136.156, 0), ...p(109.605, 0));
});

const base = shape((s, p) => {
  s.moveTo(...p(98.07, 157.68));
  s.lineTo(...p(0, 157.68));
  s.lineTo(...p(0, 115.68));
  s.lineTo(...p(98.07, 115.68));
});

const pillar = shape((s, p) => {
  s.moveTo(...p(157.68, 71.516));
  s.lineTo(...p(109.605, 105.168));
  s.lineTo(...p(109.605, 157.68));
  s.lineTo(...p(157.68, 157.68));
});

const CURVE = 14;

function piece(id: number, floors: number, s: THREE.Shape): Piece {
  const pts = s.getPoints(CURVE);
  const clean = pts.filter((v, i) => v.distanceTo(pts[(i + 1) % pts.length]) > 1e-4);
  // Counter-clockwise, so the outward normal is always the edge turned by -90deg.
  if (THREE.ShapeUtils.isClockWise(clean)) clean.reverse();
  return { id, floors, shape: s, outline: clean };
}

/** The arch block is the tower, the pillar a lower tower, the base bar the podium. */
export const PIECES: Piece[] = [piece(0, 24, arch), piece(1, 6, base), piece(2, 17, pillar)];

/** Polygon moved inwards by d, with mitred corners. */
export function inset(poly: THREE.Vector2[], d: number): THREE.Vector2[] {
  const n = poly.length;
  return poly.map((p, i) => {
    const a = poly[(i - 1 + n) % n];
    const b = poly[(i + 1) % n];
    const e1 = p.clone().sub(a).normalize();
    const e2 = b.clone().sub(p).normalize();
    const n1 = new THREE.Vector2(-e1.y, e1.x);
    const n2 = new THREE.Vector2(-e2.y, e2.x);
    const m = n1.clone().add(n2);
    return p.clone().add(m.multiplyScalar(d / (1 + n1.dot(n2))));
  });
}

export function inside(poly: THREE.Vector2[], x: number, y: number) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) hit = !hit;
  }
  return hit;
}
