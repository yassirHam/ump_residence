import * as THREE from "three";

/**
 * Free 3D view: the user orbits, pans and zooms around the model at its current
 * construction stage. Spherical coordinates around `target`:
 * position = target + r * (sin(phi) sin(theta), cos(phi), sin(phi) cos(theta)).
 * theta = 0 looks from the south (+z), PI/2 from the east (+x).
 */
export interface Orbit {
  theta: number;
  phi: number;
  radius: number;
  target: THREE.Vector3;
}

export interface FreeView {
  active: boolean;
  /** set when entering: the rig initialises the orbit from the current camera */
  needsInit: boolean;
  /** true while a drag is in progress; picking and hover are suspended */
  dragging: boolean;
  cur: Orbit;
  goal: Orbit;
}

export function createFreeView(): FreeView {
  const o = (): Orbit => ({ theta: 0.6, phi: 1.1, radius: 110, target: new THREE.Vector3(0, 4, 1) });
  return { active: false, needsInit: false, dragging: false, cur: o(), goal: o() };
}

export const LIMITS = { rMin: 12, rMax: 260, phiMin: 0.03, phiMax: 1.5 };

export type PresetId = "iso" | "top" | "south" | "north" | "east" | "west";

export const PRESETS: { id: PresetId; label: string; theta: number; phi: number; radius: number }[] = [
  { id: "iso", label: "3/4", theta: 0.65, phi: 1.05, radius: 120 },
  { id: "top", label: "Dessus", theta: 0, phi: 0.03, radius: 150 },
  { id: "south", label: "Sud", theta: 0, phi: 1.42, radius: 135 },
  { id: "north", label: "Nord", theta: Math.PI, phi: 1.42, radius: 135 },
  { id: "east", label: "Est", theta: Math.PI / 2, phi: 1.32, radius: 110 },
  { id: "west", label: "Ouest", theta: -Math.PI / 2, phi: 1.32, radius: 110 },
];

/** Move the goal to a preset, taking the shortest way around. */
export function goToPreset(v: FreeView, id: PresetId) {
  const p = PRESETS.find((x) => x.id === id)!;
  const cur = v.goal.theta;
  let t = p.theta;
  while (t - cur > Math.PI) t -= 2 * Math.PI;
  while (t - cur < -Math.PI) t += 2 * Math.PI;
  v.goal.theta = t;
  v.goal.phi = p.phi;
  v.goal.radius = p.radius;
  v.goal.target.set(0, 4, 1);
}

export function zoomBy(v: FreeView, factor: number) {
  v.goal.radius = THREE.MathUtils.clamp(v.goal.radius * factor, LIMITS.rMin, LIMITS.rMax);
}

export function orbitPosition(o: Orbit, out: THREE.Vector3) {
  const sp = Math.sin(o.phi);
  return out.set(o.target.x + o.radius * sp * Math.sin(o.theta), o.target.y + o.radius * Math.cos(o.phi), o.target.z + o.radius * sp * Math.cos(o.theta));
}

/** Clamp the target so panning cannot lose the building. */
export function clampTarget(t: THREE.Vector3) {
  t.x = THREE.MathUtils.clamp(t.x, -70, 70);
  t.y = THREE.MathUtils.clamp(t.y, 0, 16);
  t.z = THREE.MathUtils.clamp(t.z, -45, 45);
}
