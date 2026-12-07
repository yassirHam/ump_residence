import * as THREE from "three";

/*
  Massing of the residence in metres, traced from the RDC finishes plan
  (public/plans/rdc-revetement.webp, 1900 x 416 px, P001).
  Scale: 1 px = 0.05 m, origin at the image centre (950, 208).
  x runs west -> east, z runs north -> south (image bottom = south facade,
  which carries the 20 south rooms per floor and the study rooms).

  Heights follow project.txt: 3.2 m clear height per level. Slab thickness
  (0.30 m) and the 0.35 m ground slab build-up are visual assumptions.
*/

export const PLAN_PX_TO_M = 0.05;
export const PLAN_W_M = 1900 * PLAN_PX_TO_M; // 95 m
export const PLAN_H_M = 416 * PLAN_PX_TO_M; // 20.8 m

export const CLEAR_HEIGHT = 3.2;
export const SLAB = 0.3;
export const GROUND_BUILDUP = 0.35;
export const FLOOR_TO_FLOOR = CLEAR_HEIGHT + SLAB;
export const LEVELS = 3;
export const ROOF_Y = GROUND_BUILDUP + LEVELS * FLOOR_TO_FLOOR;

export interface RectM {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  r: number;
}

export const MAIN: RectM = { x0: -45.2, z0: -5.6, x1: 45.2, z1: 7.7, r: 3.0 };
export const NORTH_CORE: RectM = { x0: -15.75, z0: -6.4, x1: 15.75, z1: -0.5, r: 1.2 };
export const SOUTH_CORE: RectM = { x0: -16.1, z0: 6.0, x1: 16.1, z1: 9.6, r: 0.6 };
export const NORTH_HALL: RectM = { x0: -10.3, z0: -9.4, x1: 10.3, z1: -5.0, r: 1.6 };
export const STAIR_TOWERS = [
  { x: -46.1, z: 1.5, r: 1.9 },
  { x: 46.1, z: 1.5, r: 1.9 },
];

/** Every rectangle that makes up one upper floor plate. */
export const FLOOR_PLATES: RectM[] = [MAIN, NORTH_CORE, SOUTH_CORE];
/** The ground floor also has the north dining hall projection. */
export const GROUND_PLATES: RectM[] = [MAIN, NORTH_CORE, SOUTH_CORE, NORTH_HALL];

export interface FacadeSegment {
  x0: number;
  x1: number;
  z: number;
  /** +1 faces south (+z), -1 faces north (-z) */
  n: 1 | -1;
  kind: "wing" | "core";
}

export const FACADES: FacadeSegment[] = [
  { x0: -42.2, x1: -16.1, z: MAIN.z1, n: 1, kind: "wing" },
  { x0: -16.1, x1: 16.1, z: SOUTH_CORE.z1, n: 1, kind: "core" },
  { x0: 16.1, x1: 42.2, z: MAIN.z1, n: 1, kind: "wing" },
  { x0: -42.2, x1: -15.75, z: MAIN.z0, n: -1, kind: "wing" },
  { x0: -15.75, x1: 15.75, z: NORTH_CORE.z0, n: -1, kind: "core" },
  { x0: 15.75, x1: 42.2, z: MAIN.z0, n: -1, kind: "wing" },
];

export function roundedRectShape(rect: RectM, grow = 0): THREE.Shape {
  const x0 = rect.x0 - grow;
  const x1 = rect.x1 + grow;
  // Shape is drawn in the XY plane and later rotated so that shape Y becomes -Z.
  const y0 = -(rect.z1 + grow);
  const y1 = -(rect.z0 - grow);
  const r = Math.min(rect.r + grow, (x1 - x0) / 2, (y1 - y0) / 2);
  const s = new THREE.Shape();
  s.moveTo(x0 + r, y0);
  s.lineTo(x1 - r, y0);
  s.quadraticCurveTo(x1, y0, x1, y0 + r);
  s.lineTo(x1, y1 - r);
  s.quadraticCurveTo(x1, y1, x1 - r, y1);
  s.lineTo(x0 + r, y1);
  s.quadraticCurveTo(x0, y1, x0, y1 - r);
  s.lineTo(x0, y0 + r);
  s.quadraticCurveTo(x0, y0, x0 + r, y0);
  return s;
}

/**
 * three r175 builds no cap faces when bevelEnabled is false (contour list stays empty),
 * so use a zero-size single-segment bevel to get closed solids.
 */
export const NO_BEVEL = { bevelEnabled: true, bevelThickness: 0, bevelSize: 0, bevelOffset: 0, bevelSegments: 1 } as const;

/** Extrudes rectangles upward from y=0 to y=height. */
export function plateGeometry(rects: RectM[], height: number, grow = 0): THREE.BufferGeometry {
  const geos = rects.map((r) => {
    const g = new THREE.ExtrudeGeometry(roundedRectShape(r, grow), { depth: height, curveSegments: 10, ...NO_BEVEL });
    g.rotateX(-Math.PI / 2);
    return g;
  });
  const merged = mergeGeometries(geos);
  geos.forEach((g) => g.dispose());
  return merged;
}

/** Small local merge to avoid pulling in BufferGeometryUtils for one call. */
function mergeGeometries(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const nonIndexed = geos.map((g) => (g.index ? g.toNonIndexed() : g));
  let count = 0;
  nonIndexed.forEach((g) => (count += g.attributes.position.count));
  const pos = new Float32Array(count * 3);
  const nor = new Float32Array(count * 3);
  let o = 0;
  nonIndexed.forEach((g) => {
    pos.set(g.attributes.position.array as Float32Array, o * 3);
    nor.set(g.attributes.normal.array as Float32Array, o * 3);
    o += g.attributes.position.count;
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  out.computeBoundingSphere();
  nonIndexed.forEach((g, i) => {
    if (g !== geos[i]) g.dispose();
  });
  return out;
}

export interface Placement {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  ry: number;
  /** 0..1 order key used for staggered assembly */
  order: number;
  level: number;
}

const BAY = 4.0;

function baysOf(seg: FacadeSegment): number[] {
  const len = seg.x1 - seg.x0;
  const n = Math.floor(len / BAY);
  const start = seg.x0 + (len - n * BAY) / 2 + BAY / 2;
  return Array.from({ length: n }, (_, i) => start + i * BAY);
}

const span = MAIN.x1 - MAIN.x0;
const orderX = (x: number) => (x - MAIN.x0) / span;

/** Structural columns at every bay on both facades and along the corridor. */
export function columnPlacements(): Placement[] {
  const out: Placement[] = [];
  const lines = [MAIN.z0 + 0.45, -0.2, 3.2, MAIN.z1 - 0.45];
  for (let level = 0; level < LEVELS; level++) {
    const y = GROUND_BUILDUP + level * FLOOR_TO_FLOOR;
    for (let x = MAIN.x0 + 2; x <= MAIN.x1 - 2 + 1e-6; x += BAY) {
      for (const z of lines) {
        out.push({ x, y, z, sx: 0.32, sy: CLEAR_HEIGHT, sz: 0.32, ry: 0, order: orderX(x), level });
      }
    }
  }
  return out;
}

export interface GlazingPlacement extends Placement {
  type: "F1" | "P1" | "F3" | "F2";
}

/**
 * Glazing positions per bay. Types and sizes come from the joinery schedule
 * (plan P003 / CPS): F1 1.60 x 1.30, P1 0.90 x 2.20, F3 4.00 x 2.50, F2 0.30 x 0.30.
 * Positions inside a bay are illustrative; the HUD reports the contractual counts.
 */
export function glazingPlacements(): GlazingPlacement[] {
  const out: GlazingPlacement[] = [];
  for (let level = 0; level < LEVELS; level++) {
    const y0 = GROUND_BUILDUP + level * FLOOR_TO_FLOOR;
    for (const seg of FACADES) {
      const z = seg.z + seg.n * 0.03;
      const ry = seg.n === 1 ? 0 : Math.PI;
      const bays = baysOf(seg);
      if (seg.kind === "core" && seg.n === 1 && level === 0) {
        // Study rooms: four large F3 bays on the south ground floor
        const step = (seg.x1 - seg.x0) / 4;
        for (let i = 0; i < 4; i++) {
          const x = seg.x0 + step * (i + 0.5);
          out.push({ type: "F3", x, y: y0 + 0.35 + 1.25, z, sx: 4.0, sy: 2.5, sz: 1, ry, order: orderX(x), level });
        }
        continue;
      }
      if (seg.kind === "core" && seg.n === -1 && level > 0) {
        // Sanitary blocks: rows of small F2 high windows
        for (const bx of bays) {
          for (let k = -1; k <= 1; k++) {
            const x = bx + k * 1.1;
            out.push({ type: "F2", x, y: y0 + 2.6, z, sx: 0.3, sy: 0.3, sz: 1, ry, order: orderX(x), level });
          }
        }
        continue;
      }
      for (const bx of bays) {
        out.push({ type: "F1", x: bx - 0.75, y: y0 + 0.9 + 0.65, z, sx: 1.6, sy: 1.3, sz: 1, ry, order: orderX(bx), level });
        out.push({ type: "P1", x: bx + 1.05, y: y0 + 1.1, z, sx: 0.9, sy: 2.2, sz: 1, ry, order: orderX(bx), level });
      }
    }
  }
  return out;
}

/**
 * Vertical louvers along both long facades. Plans P007 show 2 250 ml of
 * timber louvers; CPS prices 250 m^2 of adjustable metal blades (15 to 60 deg).
 * Fin spacing and the wave of angles are visual; angle range is from the CPS.
 */
export function louverPlacements(): Placement[] {
  const out: Placement[] = [];
  const spacing = 0.5;
  for (let level = 0; level < LEVELS; level++) {
    const y = GROUND_BUILDUP + level * FLOOR_TO_FLOOR + SLAB;
    for (const seg of FACADES) {
      if (seg.kind === "core" && level === 0) continue; // ground-floor core stays open (entrances, study bays)
      const z = seg.z + seg.n * 0.55;
      for (let x = seg.x0 + 0.25; x < seg.x1; x += spacing) {
        const wave = 0.5 + 0.5 * Math.sin(x / 5.5 + level * 0.9);
        const angle = THREE.MathUtils.degToRad(15 + 45 * wave);
        out.push({ x, y, z, sx: 0.11, sy: CLEAR_HEIGHT - 0.05, sz: 0.36, ry: angle * seg.n, order: orderX(x), level });
      }
    }
  }
  return out;
}

/** Flat-plate solar collectors on the roof terrace, tilted to the latitude (34.65 deg). */
export function collectorPlacements(): Placement[] {
  const out: Placement[] = [];
  const xs = [-6, -3.6, -1.2, 1.2, 3.6, 6];
  xs.forEach((x, i) => {
    out.push({ x, y: ROOF_Y + 0.9, z: 2.2, sx: 2.0, sy: 0.06, sz: 1.1, ry: 0, order: i / xs.length, level: 3 });
  });
  return out;
}

export function treePlacements(): Placement[] {
  const out: Placement[] = [];
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  // East cluster (seen past the building in the closing shot) and north edge (site plan).
  // Kept clear of the camera path, which runs 30 to 50 m south of the facade.
  for (let i = 0; i < 12; i++) {
    const x = 64 + rnd() * 30;
    const z = -4 + rnd() * 22;
    const s = 0.8 + rnd() * 0.7;
    out.push({ x, y: 0, z, sx: s, sy: s, sz: s, ry: rnd() * 6, order: rnd(), level: 0 });
  }
  for (let i = 0; i < 22; i++) {
    const x = -55 + i * 5.2 + rnd() * 2;
    const z = -18 - rnd() * 6;
    const s = 0.9 + rnd() * 0.8;
    out.push({ x, y: 0, z, sx: s, sy: s, sz: s, ry: rnd() * 6, order: rnd(), level: 0 });
  }
  return out;
}

/** Athletics track lane passing south of the building, as in the render. */
export function trackCurve(): THREE.CatmullRomCurve3 {
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(-80, 0.02, 30),
    new THREE.Vector3(-40, 0.02, 16),
    new THREE.Vector3(0, 0.02, 14.5),
    new THREE.Vector3(40, 0.02, 15.5),
    new THREE.Vector3(70, 0.02, 24),
    new THREE.Vector3(95, 0.02, 40),
  ]);
}
