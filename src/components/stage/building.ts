import * as THREE from "three";
import { BODY, inset, inside, PIECES, PITCH, SLAB, toWorld, type Piece } from "./plan";

const hex = (c: string) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace); // display-referred, mixed after output encoding

/** Palette tokens (globals.css). */
export const INK = "#0e1430";
export const NAVY = "#263058";
export const SLATE = "#46538c";
export const HAZE = "#a3afd8";
export const ICE = "#dce3f5";
export const LAMP = "#ffb85c";

export const KEY_DIR = new THREE.Vector3(-0.62, 0.62, 0.72).normalize();

export const uniforms = {
  uRise: { value: 0 },
  uExplode: { value: 0 },
  uW: { value: new Float32Array(7) },
  uLit: { value: 0 },
  uAmbient: { value: 0 },
  uFlat: { value: 1 },
  uProps: { value: 0 },
  uTime: { value: 0 },
  uFlatColor: { value: hex(ICE) },
  uLampColor: { value: hex(LAMP) },
  uGlass: { value: hex("#1a2348") },
  uSky: { value: hex(SLATE) },
  uKeyView: { value: new THREE.Vector3() },
};

/**
 * aPart = (floor, floors in this piece, seed, piece id).
 * The stack telescopes: at uRise 0 every floor lies in the ground plane (the flat mark);
 * as it grows the roof goes up first and each floor below is picked up in turn.
 */
const VERTEX_HEAD = /* glsl */ `
attribute vec4 aPart;
uniform float uRise, uExplode, uW[7], uLit, uAmbient, uProps, uTime;
varying float vLamp;
varying vec4 vPart;
varying vec3 vLocal;
const float PITCH = ${PITCH.toFixed(4)};
float levelY(float f, float n, float piece) {
  float up = max(0.0, f - n * (1.0 - uRise));
  float hall = piece > 0.5 && piece < 1.5 ? uW[1] * 1.5 * min(up, 1.0) : 0.0;
  return up * (PITCH + uExplode * 0.5) + hall;
}
float grown(float f, float n) { return clamp(f + 1.0 - n * (1.0 - uRise), 0.0, 1.0); }
`;

const PARTS = {
  slab: /* glsl */ `
    transformed.y *= min(1.0, uRise * 12.0);
    transformed.y += levelY(aPart.x, aPart.y, aPart.w);
    float sweep = smoothstep(0.0, 2.5, uW[3] * 28.0 - aPart.x);
    vLamp = sweep * (abs(normal.y) < 0.5 ? 0.86 + 0.14 * sin(uTime * 1.1 - aPart.x * 0.55) : 0.06);
  `,
  body: /* glsl */ `
    float open = (aPart.w > 0.5 && aPart.w < 1.5 && aPart.x < 0.5) ? 1.0 - uW[1] : 1.0;
    transformed.y *= grown(aPart.x, aPart.y) * open;
    transformed.y += levelY(aPart.x, aPart.y, aPart.w) + ${SLAB.toFixed(3)} * min(1.0, uRise * 12.0);
    vLamp = 0.0;
  `,
  window: /* glsl */ `
    float open = (aPart.w > 0.5 && aPart.w < 1.5 && aPart.x < 0.5) ? 1.0 - uW[1] : 1.0;
    float g = grown(aPart.x, aPart.y) * open;
    transformed.y = (transformed.y + ${(SLAB + BODY / 2).toFixed(4)}) * g + levelY(aPart.x, aPart.y, aPart.w);
    transformed.x *= step(0.3, g);
    float turn = fract(aPart.z * 7.31 + uTime * 0.004 * (0.4 + aPart.z));
    float some = 1.0 - smoothstep(uAmbient - 0.012, uAmbient + 0.001, turn);
    float bms = smoothstep(0.0, 1.0, uW[0] * 27.0 - aPart.x - aPart.z * 1.6);
    float all = smoothstep(aPart.z * 0.85, aPart.z * 0.85 + 0.15, uLit);
    vLamp = max(max(some, bms), all) * g;
  `,
  // Roof panels: lie flat until the solar step tips them towards the sun.
  panel: /* glsl */ `
    float a = 0.06 + 0.42 * uW[4];
    transformed = vec3(transformed.x, transformed.y * cos(a) - transformed.z * sin(a), transformed.y * sin(a) + transformed.z * cos(a));
    transformed *= uProps;
    transformed.y += levelY(aPart.y, aPart.y, aPart.w) + ${(SLAB + 0.16).toFixed(3)};
    vLamp = smoothstep(0.0, 0.35, uW[4] * 1.35 - aPart.z) * step(0.5, normal.y);
  `,
  // Risers span the whole height: position.y 0..1 becomes floor 0..n.
  riser: /* glsl */ `
    float t = position.y;
    float w = uW[2];
    transformed.xz *= step(0.004, w);
    transformed.y = levelY(t * aPart.y, aPart.y, 0.0) * smoothstep(0.0, 0.7, w);
    vLamp = 1.0;
  `,
  // Horizontal links from the trunk into the pieces, one after another up the shaft.
  link: /* glsl */ `
    float w = smoothstep(0.0, 0.3, uW[2] * 1.3 - aPart.z);
    transformed.x *= w;
    transformed.yz *= step(0.004, w);
    transformed.y += levelY(aPart.x, aPart.y, 0.0) + 0.4;
    vLamp = 1.0;
  `,
  plant: /* glsl */ `
    transformed *= step(0.004, uW[1]);
    transformed.y *= uW[1];
    transformed.y += ${SLAB.toFixed(3)};
    vLamp = uW[1] * aPart.z;
  `,
  site: /* glsl */ `
    transformed *= uProps;
    vLamp = uW[5] * aPart.z;
  `,
  node: /* glsl */ `
    float w = smoothstep(0.0, 0.25, uW[6] * 1.25 - aPart.z);
    transformed *= w;
    transformed.y += levelY(aPart.x, aPart.y, aPart.w) + ${(SLAB + BODY / 2).toFixed(4)};
    vLamp = 1.0;
  `,
  ground: "vLamp = 0.0;",
} as const;

type Part = keyof typeof PARTS;

const FRAGMENT_HEAD = /* glsl */ `
uniform float uRise, uFlat, uTime, uLit, uW[7];
uniform vec3 uFlatColor, uLampColor, uGlass, uSky, uKeyView;
varying float vLamp;
varying vec4 vPart;
varying vec3 vLocal;
`;

const FRAGMENT_TAIL: Partial<Record<Part, string>> = {
  window: /* glsl */ `
    float h = vLocal.y / ${(BODY * 0.74).toFixed(4)} + 0.5;
    vec3 glass = mix(uGlass, uSky, 0.10 + 0.34 * h * fract(vPart.z * 3.7) + 0.16 * max(0.0, dot(normal, uKeyView)));
    vec3 room = uLampColor * (0.82 + 0.18 * fract(vPart.z * 11.3)) * (0.88 + 0.12 * h);
    gl_FragColor.rgb = mix(glass, room, vLamp);
  `,
  panel: /* glsl */ `
    vec2 cell = abs(fract(vLocal.xz * vec2(5.0, 4.0)) - 0.5);
    float line = smoothstep(0.40, 0.46, max(cell.x, cell.y));
    gl_FragColor.rgb = mix(gl_FragColor.rgb, uLampColor * (1.0 - 0.45 * line), vLamp);
  `,
  ground: /* glsl */ `
    float r = length(vLocal.xz);
    float spill = max(uLit, uW[0]) * 0.20 * smoothstep(13.0, 4.0, r) + uW[5] * 0.10 * smoothstep(6.0, 0.0, length(vLocal.xz - vec2(5.0, 6.0)));
    gl_FragColor.rgb = mix(gl_FragColor.rgb, uLampColor, spill);
    gl_FragColor.a *= 0.8 * smoothstep(16.0, 5.0, r) * (1.0 - uFlat);
    gl_FragColor.a *= smoothstep(0.3, 0.8, uRise);
  `,
};
const DEFAULT_TAIL = /* glsl */ `
    gl_FragColor.rgb = mix(gl_FragColor.rgb, uLampColor * (0.72 + 0.28 * max(0.0, dot(normal, uKeyView))), vLamp);
`;

function patchVertex(source: string, part: Part) {
  return source
    .replace("#include <common>", `#include <common>\n${VERTEX_HEAD}`)
    .replace("#include <begin_vertex>", `#include <begin_vertex>\nvPart = aPart;\nvLocal = position;\n${PARTS[part]}`);
}

function material(part: Part, options: THREE.MeshStandardMaterialParameters) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0, dithering: true, ...options });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = patchVertex(shader.vertexShader, part);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${FRAGMENT_HEAD}`)
      .replace(
        "#include <dithering_fragment>",
        `${FRAGMENT_TAIL[part] ?? DEFAULT_TAIL}\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uFlatColor, uFlat);\n#include <dithering_fragment>`,
      );
  };
  m.customProgramCacheKey = () => `nest-${part}`;
  return m;
}

function depthMaterial(part: Part) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = patchVertex(shader.vertexShader, part);
  };
  m.customProgramCacheKey = () => `nest-depth-${part}`;
  return m;
}

/** Deterministic noise, so the window rhythm is the same on every visit. */
function random(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Item = { matrix: THREE.Matrix4; part: [number, number, number, number] };

function instanced(geometry: THREE.BufferGeometry, items: Item[], part: Part, options: THREE.MeshStandardMaterialParameters, shadow = false) {
  const mesh = new THREE.InstancedMesh(geometry, material(part, options), items.length);
  const parts = new Float32Array(items.length * 4);
  items.forEach((it, i) => {
    mesh.setMatrixAt(i, it.matrix);
    parts.set(it.part, i * 4);
  });
  geometry.setAttribute("aPart", new THREE.InstancedBufferAttribute(parts, 4));
  mesh.frustumCulled = false; // floors are moved in the vertex shader
  if (shadow) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.customDepthMaterial = depthMaterial(part);
  }
  return mesh;
}

function extrude(points: THREE.Vector2[], height: number) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(points), { depth: height, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  return g;
}

const place = (x: number, y: number, z: number, ry = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(sx, sy, sz));

/** The slit between tower and pillar stays solid on both sides: the mark's cut, not facade. */
const isCut = (e: THREE.Vector2) => Math.abs(e.y / e.x - 0.7) < 0.02 && e.length() > 1.5;

function windows(piece: Piece, rand: () => number): Item[] {
  const body = inset(piece.outline, 0.1);
  const out: Item[] = [];
  body.forEach((a, i) => {
    const b = body[(i + 1) % body.length];
    const e = b.clone().sub(a);
    const len = e.length();
    if (len < 0.2 || isCut(e)) return;
    const dir = e.clone().normalize();
    const normal = new THREE.Vector2(dir.y, -dir.x);
    const n = Math.max(1, Math.round((len - 0.12) / 0.34));
    const step = (len - (n > 1 ? 0.12 : 0)) / n;
    const angle = Math.atan2(normal.x, -normal.y); // shape y is -z
    for (let k = 0; k < n; k++) {
      const p = a.clone().addScaledVector(dir, (n > 1 ? 0.06 : 0) + step * (k + 0.5)).addScaledVector(normal, 0.012);
      const m = place(p.x, 0, -p.y, angle, step * 0.8, 1, 1);
      for (let f = 0; f < piece.floors; f++) out.push({ matrix: m, part: [f, piece.floors, rand(), piece.id] });
    }
  });
  return out;
}

function carGeometry() {
  const s = new THREE.Shape();
  s.moveTo(-0.58, 0.07);
  s.lineTo(-0.57, 0.22);
  s.lineTo(-0.46, 0.25);
  s.lineTo(-0.26, 0.38);
  s.lineTo(0.14, 0.38);
  s.lineTo(0.36, 0.25);
  s.lineTo(0.55, 0.21);
  s.lineTo(0.58, 0.07);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.46, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.03, bevelSegments: 1 });
  g.translate(0, 0, -0.23);
  return g;
}

export function createBuilding() {
  const group = new THREE.Group();
  const rand = random(20);
  const add = (m: THREE.Object3D) => group.add(m);

  const win: Item[] = [];
  const panels: Item[] = [];
  const nodes: Item[] = [];

  for (const piece of PIECES) {
    const n = piece.floors;
    const at = new THREE.Matrix4();
    const floors = (count: number): Item[] => Array.from({ length: count }, (_, f) => ({ matrix: at, part: [f, n, rand(), piece.id] }));
    add(instanced(extrude(piece.outline, SLAB), floors(n + 1), "slab", { color: "#434e7c" }, true));
    add(instanced(extrude(inset(piece.outline, 0.1), BODY), floors(n), "body", { color: "#1d264a" }, true));
    win.push(...windows(piece, rand));

    const roof = inset(piece.outline, 0.42);
    const w = 0.84;
    const d = 0.56;
    for (let x = -4.6; x <= 4.6; x += 0.96) {
      for (let y = -4.6; y <= 4.6; y += 0.8) {
        const fits = [-1, 1].every((i) => [-1, 1].every((j) => inside(roof, x + (i * w) / 2, y + (j * d) / 2)));
        if (fits) panels.push({ matrix: place(x, 0, -y), part: [n, n, (x + 4.6) / 12 + rand() * 0.15, piece.id] });
      }
    }

    // A corner is any vertex that really turns; the round corner of the arch has none.
    piece.outline.forEach((p, i) => {
      const a = piece.outline[(i - 1 + piece.outline.length) % piece.outline.length];
      const b = piece.outline[(i + 1) % piece.outline.length];
      const turn = Math.abs(p.clone().sub(a).normalize().cross(b.clone().sub(p).normalize()));
      if (turn < 0.4) return;
      for (let f = 0; f < n; f++) nodes.push({ matrix: place(p.x, 0, -p.y), part: [f, n, (f / 24) * 0.8 + rand() * 0.2, piece.id] });
    });
  }

  add(instanced(new THREE.PlaneGeometry(1, BODY * 0.74), win, "window", {}));
  add(instanced(new THREE.BoxGeometry(0.84, 0.045, 0.56), panels, "panel", { color: "#2b3768", roughness: 0.4 }));
  add(instanced(new THREE.BoxGeometry(0.2, 0.2, 0.2), nodes, "node", { color: LAMP }));

  // SCADA: one trunk in the shared courtyard, a riser on each piece, links between them.
  const trunk = toWorld(79, 84);
  const heads: { at: [number, number]; n: number; floors: number[] }[] = [
    { at: toWorld(50.5, 84), n: 24, floors: [3, 8, 13, 18, 22] },
    { at: toWorld(79, 50.5), n: 24, floors: [5, 10, 15, 20] },
    { at: toWorld(107, 112), n: 17, floors: [2, 6, 10, 14] },
    { at: toWorld(79, 113), n: 6, floors: [1, 4] },
  ];
  const tall = new THREE.BoxGeometry(0.13, 1, 0.13, 1, 48, 1).translate(0, 0.5, 0);
  add(instanced(tall, [{ matrix: place(trunk[0], 0, trunk[1], 0, 2, 1, 2), part: [0, 24, 0, 0] }, ...heads.map((h): Item => ({ matrix: place(h.at[0], 0, h.at[1]), part: [0, h.n, 0, 0] }))], "riser", { color: LAMP }));
  const links = heads.flatMap((h) =>
    h.floors.map((f): Item => {
      const dx = h.at[0] - trunk[0];
      const dz = h.at[1] - trunk[1];
      // All links hang off the tower's floor grid so they stay level while the floors part.
      return { matrix: place(trunk[0], 0, trunk[1], -Math.atan2(dz, dx), Math.hypot(dx, dz), 1, 1), part: [f, 24, f / 24, 0] };
    }),
  );
  add(instanced(new THREE.BoxGeometry(1, 0.1, 0.1).translate(0.5, 0, 0), links, "link", { color: LAMP }));

  // Automation: boilers, pipework and switchboards standing in the open podium hall.
  const boilers: Item[] = [-4.1, -2.9, -1.7].map((x, i) => ({ matrix: place(x, 0, 3.75, 0, 0.46, 1.45, 0.46), part: [0, 6, i === 1 ? 1 : 0.35, 1] }));
  boilers.push(...[-4.1, -2.9, -1.7].map((x): Item => ({ matrix: place(x, 1.45, 3.75, 0, 0.14, 0.5, 0.14), part: [0, 6, 1, 1] })));
  add(instanced(new THREE.CylinderGeometry(1, 1, 1, 28).translate(0, 0.5, 0), boilers, "plant", { color: "#5d699c" }));
  const boxes: Item[] = [
    { matrix: place(-2.35, 0.55, 4.45, 0, 4.4, 0.1, 0.1), part: [0, 6, 1, 1] },
    { matrix: place(-2.35, 0.95, 4.45, 0, 4.4, 0.1, 0.1), part: [0, 6, 1, 1] },
    ...[-4.1, -2.9, -1.7].flatMap((x): Item[] => [0.55, 0.95].map((y) => ({ matrix: place(x, y, 4.25, 0, 0.1, 0.1, 0.5), part: [0, 6, 1, 1] }))),
    ...[0, 1, 2, 3].flatMap((i): Item[] => [
      { matrix: place(-0.62 + i * 0.44, 0, 3.7, 0, 0.4, 1.25, 0.5), part: [0, 6, 0.12, 1] },
      { matrix: place(-0.62 + i * 0.44, 0.75, 3.97, 0, 0.26, 0.3, 0.05), part: [0, 6, 1, 1] },
    ]),
  ];
  add(instanced(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), boxes, "plant", { color: "#5d699c" }));

  // EV: charger posts and bays along the street side of the pillar.
  const bays = [1.9, 2.95, 4.0, 5.05];
  const posts: Item[] = bays.flatMap((x): Item[] => [
    { matrix: place(x, 0, 5.75, 0, 0.2, 0.78, 0.14), part: [0, 0, 0.1, 0] },
    { matrix: place(x, 0.42, 5.83, 0, 0.15, 0.28, 0.04), part: [0, 0, 1, 0] },
    { matrix: place(x - 0.5, 0.005, 6.75, 0, 0.045, 0.02, 1.5), part: [0, 0, 1, 0] },
  ]);
  posts.push({ matrix: place(5.6, 0.005, 6.75, 0, 0.045, 0.02, 1.5), part: [0, 0, 1, 0] });
  add(instanced(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), posts, "site", { color: "#4d5989" }));
  add(instanced(carGeometry(), [1.95, 4.05, 5.1].map((x, i): Item => ({ matrix: place(x - 0.0, 0, 6.8, -Math.PI / 2 + (i === 1 ? 0.03 : 0)), part: [0, 0, 0, 0] })), "site", { color: "#37426f", roughness: 0.45 }, true));

  const ground = instanced(new THREE.CircleGeometry(18, 48).rotateX(-Math.PI / 2), [{ matrix: place(0, -0.02, 0), part: [0, 0, 0, 0] }], "ground", {
    color: "#1d2750",
    transparent: true,
    depthWrite: false,
  });
  ground.receiveShadow = true;
  ground.renderOrder = -1;
  add(ground);

  return group;
}
