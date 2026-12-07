import { createContext, memo, useCallback, useContext, useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  CLEAR_HEIGHT,
  FLOOR_PLATES,
  FLOOR_TO_FLOOR,
  GROUND_BUILDUP,
  GROUND_PLATES,
  LEVELS,
  MAIN,
  PLAN_H_M,
  PLAN_W_M,
  ROOF_Y,
  SLAB,
  STAIR_TOWERS,
  collectorPlacements,
  columnPlacements,
  glazingPlacements,
  louverPlacements,
  plateGeometry,
  roundedRectShape,
  trackCurve,
  treePlacements,
  type Placement,
  NO_BEVEL,
} from "./buildingModel";
import { LIMITS, clampTarget, orbitPosition, type FreeView } from "./freeView";
import { hoverLabel, type GlazingCode, type PartHit, type PartId } from "./parts";

type ProgressRef = MutableRefObject<number>;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** Staggered local progress: element with order key k starts later along the sweep. */
const stagger = (t: number, k: number, spread = 0.6) => clamp01((t - k * spread) / (1 - spread));

const yFloor = (l: number) => GROUND_BUILDUP + l * FLOOR_TO_FLOOR;

const COLORS = {
  nightSky: new THREE.Color("#11130c"),
  dawnSky: new THREE.Color("#b7ccd2"),
  nightGround: new THREE.Color("#1a1d15"),
  dawnGround: new THREE.Color("#6c6f66"),
  brick: new THREE.Color("#9c5a3e"),
  plaster: new THREE.Color("#e9e7de"),
  concrete: new THREE.Color("#8f9088"),
  line: new THREE.Color("#cbb99f"),
  // Light theme: the story opens on a pale drafting table instead of a night sky
  paperSky: new THREE.Color("#eef0ec"),
  paperGround: new THREE.Color("#e4e7e2"),
  ink: new THREE.Color("#3b352b"),
  lineDark: new THREE.Color("#cbb99f"),
  plasterLine: new THREE.Color("#ecede6"),
  dustDark: new THREE.Color("#e8e2d9"),
  dustLight: new THREE.Color("#5c625b"),
  reticleDark: new THREE.Color("#f2f0e7"),
  reticleLight: new THREE.Color("#1d211c"),
};

/** Theme read by the render loop; set from the DOM (html.light) by BuildingScene. */
export const SCENE_THEME = { light: false };

/* ------------------------------------------------------------------ */
/* Camera path                                                         */
/* ------------------------------------------------------------------ */

const CAM_KEYS: { p: number; pos: [number, number, number]; look: [number, number, number] }[] = [
  { p: 0.0, pos: [0, 170, 2], look: [0, 0, 0] },
  { p: 0.1, pos: [0, 98, 8], look: [0, 0, 0] },
  { p: 0.2, pos: [34, 70, 72], look: [0, 0, 0] },
  { p: 0.3, pos: [58, 38, 62], look: [0, 3, 0] },
  { p: 0.46, pos: [-44, 30, 64], look: [0, 5, 0] },
  { p: 0.58, pos: [-40, 13, 50], look: [-8, 5, 4] },
  { p: 0.68, pos: [34, 12, 44], look: [4, 5, 5] },
  { p: 0.78, pos: [42, 46, 32], look: [0, 9, 0] },
  { p: 0.88, pos: [54, 8.5, 30], look: [8, 5, 7] },
  { p: 1.0, pos: [-64, 3.4, 33], look: [12, 6.2, 4] },
];

export interface FocusPose {
  pos: THREE.Vector3;
  look: THREE.Vector3;
}
type FocusRef = MutableRefObject<FocusPose | null>;

/** Callbacks from the scene to the DOM layer. Must be referentially stable. */
export interface SceneApi {
  pick: (hit: PartHit) => void;
  hover: (label: string | null, x: number, y: number) => void;
  miss: () => void;
}

/** Parts can only be picked while the 3D model is the main subject (after the site plan, before the render). */
const PICK_RANGE: [number, number] = [0.11, 0.93];

type FreeRef = MutableRefObject<FreeView>;

function CameraRig({ progress, focus, free }: { progress: ProgressRef; focus: FocusRef; free: FreeRef }) {
  const { camera, pointer, size } = useThree();
  const curves = useMemo(() => {
    const pos = new THREE.CatmullRomCurve3(CAM_KEYS.map((k) => new THREE.Vector3(...k.pos)), false, "centripetal");
    const look = new THREE.CatmullRomCurve3(CAM_KEYS.map((k) => new THREE.Vector3(...k.look)), false, "centripetal");
    return { pos, look };
  }, []);
  const tmpP = useMemo(() => new THREE.Vector3(), []);
  const tmpL = useMemo(() => new THREE.Vector3(), []);
  const outP = useMemo(() => new THREE.Vector3(), []);
  const outL = useMemo(() => new THREE.Vector3(), []);
  const lastFocus = useRef<FocusPose>({ pos: new THREE.Vector3(), look: new THREE.Vector3() });
  const orbP = useMemo(() => new THREE.Vector3(), []);
  const baseP = useMemo(() => new THREE.Vector3(), []);
  const baseL = useMemo(() => new THREE.Vector3(), []);
  const smooth = useRef({ p: progress.current, px: 0, py: 0, f: 0, sx: 0, sy: 0, zoom: 1, free: 0 });

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    const s = smooth.current;
    s.p = THREE.MathUtils.damp(s.p, progress.current, 6, dt);
    s.px = THREE.MathUtils.damp(s.px, pointer.x, 2.5, dt);
    s.py = THREE.MathUtils.damp(s.py, pointer.y, 2.5, dt);
    const p = s.p;
    let i = 0;
    while (i < CAM_KEYS.length - 2 && p > CAM_KEYS[i + 1].p) i++;
    const a = CAM_KEYS[i];
    const b = CAM_KEYS[i + 1];
    const local = easeInOut(seg(p, a.p, b.p));
    const u = (i + local) / (CAM_KEYS.length - 1);
    curves.pos.getPoint(u, tmpP);
    curves.look.getPoint(u, tmpL);

    // Free view: orbit around the model, starting from wherever the camera is now
    const fv = free.current;
    if (fv.active && fv.needsInit) {
      fv.needsInit = false;
      const tgt = new THREE.Vector3(0, 4, 1);
      const off = camera.position.clone().sub(tgt);
      const r = THREE.MathUtils.clamp(off.length(), LIMITS.rMin, LIMITS.rMax);
      const o = { theta: Math.atan2(off.x, off.z), phi: THREE.MathUtils.clamp(Math.acos(THREE.MathUtils.clamp(off.y / off.length(), -1, 1)), LIMITS.phiMin, LIMITS.phiMax), radius: r };
      Object.assign(fv.cur, o);
      Object.assign(fv.goal, o);
      fv.cur.target.copy(tgt);
      fv.goal.target.copy(tgt);
    }
    const c = fv.cur;
    const g = fv.goal;
    c.theta = THREE.MathUtils.damp(c.theta, g.theta, 7, dt);
    c.phi = THREE.MathUtils.damp(c.phi, g.phi, 7, dt);
    c.radius = THREE.MathUtils.damp(c.radius, g.radius, 6, dt);
    c.target.x = THREE.MathUtils.damp(c.target.x, g.target.x, 7, dt);
    c.target.y = THREE.MathUtils.damp(c.target.y, g.target.y, 7, dt);
    c.target.z = THREE.MathUtils.damp(c.target.z, g.target.z, 7, dt);
    orbitPosition(c, orbP);
    s.free = THREE.MathUtils.damp(s.free, fv.active ? 1 : 0, 4, dt);
    const kf = easeInOut(s.free);
    baseP.lerpVectors(tmpP, orbP, kf);
    baseL.lerpVectors(tmpL, c.target, kf);

    // Inspection: blend from the current view to the clicked part, and back on close
    const f = focus.current;
    if (f) {
      lastFocus.current.pos.copy(f.pos);
      lastFocus.current.look.copy(f.look);
    }
    s.f = THREE.MathUtils.damp(s.f, f ? 1 : 0, 3.2, dt);
    const k = easeInOut(s.f);
    outP.lerpVectors(baseP, lastFocus.current.pos, k);
    outL.lerpVectors(baseL, lastFocus.current.look, k);

    const dist = outP.distanceTo(outL);
    // Parallax only in the opening: once parts are pickable, the camera must not move under a still cursor
    const parallax = (1 - k) * (1 - kf) * (1 - seg(p, 0.08, 0.11));
    outP.x += s.px * dist * 0.025 * parallax;
    outP.y += s.py * dist * 0.012 * parallax;
    camera.position.copy(outP);
    camera.lookAt(outL);

    // Framing: keep the building in the free area between the phase rail and the side panel
    // (desktop), or above the bottom panel (mobile), instead of behind the panel.
    const desk = size.width >= 768;
    const hud = p > 0.05 && p < 0.94;
    const tx = hud && desk ? size.width * 0.09 : 0;
    const ty = hud && !desk ? size.height * 0.17 : 0;
    const tz = hud ? (desk ? 0.84 : 0.86) : 1;
    s.sx = THREE.MathUtils.damp(s.sx, tx, 4, dt);
    s.sy = THREE.MathUtils.damp(s.sy, ty, 4, dt);
    s.zoom = THREE.MathUtils.damp(s.zoom, tz, 4, dt);
    const cam = camera as THREE.PerspectiveCamera;
    cam.setViewOffset(size.width, size.height, s.sx, s.sy, size.width, size.height);
    cam.zoom = s.zoom;
    cam.updateProjectionMatrix();
  });
  return null;
}

/**
 * Drag to orbit, right-drag or Shift-drag to pan, wheel or pinch to zoom.
 * Listens on the canvas only while the free view is on. A drag sets free.dragging,
 * which suspends hover; R3F's click delta (> 6 px ignored in usePick) keeps a drag
 * from being read as a click on a part.
 */
function FreeControls({ free, focus }: { free: FreeRef; focus: FocusRef }) {
  const { gl, camera } = useThree();
  useEffect(() => {
    const el = gl.domElement;
    const pts = new Map<number, { x: number; y: number }>();
    let moved = 0;
    let pinch = 0;
    const fwd = new THREE.Vector3();
    const right = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);

    const on = () => free.current.active && !focus.current;
    const down = (e: PointerEvent) => {
      if (!on()) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      moved = 0;
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        pinch = Math.hypot(a.x - b.x, a.y - b.y);
      }
    };
    const move = (e: PointerEvent) => {
      const prev = pts.get(e.pointerId);
      if (!prev || !on()) return;
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 4 && !free.current.dragging) {
        free.current.dragging = true;
        el.style.cursor = "grabbing";
        try {
          el.setPointerCapture(e.pointerId);
        } catch {
          /* pointer already released */
        }
      }
      if (!free.current.dragging) return;
      const g = free.current.goal;
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch > 0) g.radius = THREE.MathUtils.clamp(g.radius * (pinch / d), LIMITS.rMin, LIMITS.rMax);
        pinch = d;
        return;
      }
      const pan = e.shiftKey || (e.buttons & 2) === 2 || (e.buttons & 4) === 4;
      if (pan) {
        camera.getWorldDirection(fwd);
        right.crossVectors(fwd, up).normalize();
        const k = g.radius * 0.0016;
        g.target.addScaledVector(right, -dx * k);
        g.target.y += dy * k;
        clampTarget(g.target);
      } else {
        g.theta -= dx * 0.006;
        g.phi = THREE.MathUtils.clamp(g.phi - dy * 0.005, LIMITS.phiMin, LIMITS.phiMax);
      }
    };
    const up_ = (e: PointerEvent) => {
      pts.delete(e.pointerId);
      if (pts.size === 0 && free.current.dragging) {
        // Release one frame later so the click that R3F fires on pointerup still sees the drag
        requestAnimationFrame(() => {
          free.current.dragging = false;
          el.style.cursor = "";
        });
      }
    };
    const wheel = (e: WheelEvent) => {
      if (!on()) return;
      e.preventDefault();
      const g = free.current.goal;
      g.radius = THREE.MathUtils.clamp(g.radius * Math.exp(e.deltaY * 0.0012), LIMITS.rMin, LIMITS.rMax);
    };
    const ctx = (e: MouseEvent) => on() && e.preventDefault();
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up_);
    window.addEventListener("pointercancel", up_);
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("contextmenu", ctx);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up_);
      window.removeEventListener("pointercancel", up_);
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("contextmenu", ctx);
    };
  }, [gl, camera, free, focus]);

  // Touch: let the gestures drive the view instead of scrolling the page
  useFrame(() => {
    const want = free.current.active ? "none" : "";
    if (gl.domElement.style.touchAction !== want) gl.domElement.style.touchAction = want;
  });
  return null;
}

/* ------------------------------------------------------------------ */
/* Picking                                                             */
/* ------------------------------------------------------------------ */

interface PickApi {
  allowed: () => boolean;
  dragging: () => boolean;
  select: (hit: PartHit, pose: FocusPose, point: THREE.Vector3, normal: THREE.Vector3) => void;
  hoverOn: (key: string, hit: PartHit, x: number, y: number, point: THREE.Vector3, normal: THREE.Vector3) => void;
  hoverOff: (key: string) => void;
}
const PickCtx = createContext<PickApi | null>(null);

const _m4 = new THREE.Matrix4();
const _m3 = new THREE.Matrix3();

function worldNormal(e: ThreeEvent<PointerEvent | MouseEvent>): THREE.Vector3 {
  const n = e.face ? e.face.normal.clone() : new THREE.Vector3(0, 1, 0);
  const obj = e.object as THREE.Mesh;
  if ((obj as THREE.InstancedMesh).isInstancedMesh && e.instanceId !== undefined) {
    (obj as THREE.InstancedMesh).getMatrixAt(e.instanceId, _m4);
    _m4.premultiply(obj.matrixWorld);
  } else {
    _m4.copy(obj.matrixWorld);
  }
  return n.applyMatrix3(_m3.getNormalMatrix(_m4)).normalize();
}

function makeHit(part: PartId, p: THREE.Vector3, extra?: Partial<PartHit>): PartHit {
  const level = Math.max(0, Math.min(LEVELS - 1, Math.floor((p.y - GROUND_BUILDUP) / FLOOR_TO_FLOOR)));
  const side: PartHit["side"] = Math.abs(p.x) > MAIN.x1 - 1 ? (p.x > 0 ? "E" : "O") : p.z > 1 ? "S" : "N";
  return { part, point: [p.x, p.y, p.z], level, side, core: Math.abs(p.x) < 16.2, ...extra };
}

const FOCUS_DIST: Record<PartId, number> = {
  glazing: 9,
  louvers: 10,
  walls: 26,
  columns: 17,
  floor: 24,
  ground: 34,
  stairs: 20,
  roof: 34,
  collectors: 15,
};

function focusPose(hit: PartHit, p: THREE.Vector3, n: THREE.Vector3): FocusPose {
  const d = hit.glazing === "F3" ? 14 : FOCUS_DIST[hit.part];
  const look = p.clone();
  const pos = p.clone();
  if (n.y > 0.6 || hit.part === "roof" || hit.part === "collectors") {
    pos.add(new THREE.Vector3(d * 0.25, d * 0.8, d * 0.6));
  } else {
    // Facade elements: look from outside the facade they belong to (instance face normals of
    // rotated louvers point sideways and would put the camera inside the building)
    const SIDE_N: Record<PartHit["side"], [number, number]> = { S: [0, 1], N: [0, -1], E: [1, 0], O: [-1, 0] };
    const useSide = hit.part === "louvers" || hit.part === "glazing" || hit.part === "walls" || hit.part === "columns";
    const h = useSide ? new THREE.Vector3(SIDE_N[hit.side][0], 0, SIDE_N[hit.side][1]) : new THREE.Vector3(n.x, 0, n.z);
    if (h.lengthSq() < 1e-4) h.set(0, 0, Math.sign(p.z) || 1);
    h.normalize();
    const perp = new THREE.Vector3(-h.z, 0, h.x);
    pos.addScaledVector(h, d).addScaledVector(perp, d * 0.3);
    pos.y += d * 0.2;
    pos.y = Math.max(pos.y, 1.6);
  }
  return { pos, look };
}

/** Pointer handlers for one pickable mesh. `extra` adds per-instance detail (e.g. glazing type). */
function usePick(part: PartId, extra?: (e: ThreeEvent<PointerEvent | MouseEvent>) => Partial<PartHit>) {
  const api = useContext(PickCtx);
  return useMemo(() => {
    if (!api) return {};
    const ok = (e: ThreeEvent<PointerEvent | MouseEvent>) => api.allowed() && e.object.visible;
    const key = (e: ThreeEvent<PointerEvent | MouseEvent>) => `${e.object.uuid}:${e.instanceId ?? ""}`;
    return {
      onClick: (e: ThreeEvent<MouseEvent>) => {
        if (!ok(e) || e.delta > 6 || api.dragging()) return;
        e.stopPropagation();
        const n = worldNormal(e);
        const hit = makeHit(part, e.point, extra?.(e));
        api.select(hit, focusPose(hit, e.point, n), e.point.clone(), n);
      },
      onPointerMove: (e: ThreeEvent<PointerEvent>) => {
        if (!ok(e) || api.dragging()) return;
        e.stopPropagation();
        api.hoverOn(key(e), makeHit(part, e.point, extra?.(e)), e.nativeEvent.clientX, e.nativeEvent.clientY, e.point, worldNormal(e));
      },
      onPointerOut: (e: ThreeEvent<PointerEvent>) => api.hoverOff(key(e)),
    };
  }, [api, part, extra]);
}

interface Marker {
  pos: THREE.Vector3;
  normal: THREE.Vector3;
  mode: "off" | "hover" | "focus";
}

/** Ring that sits on the hovered surface, and pulses on the inspected one. */
function Reticle({ marker }: { marker: MutableRefObject<Marker> }) {
  const ring = useRef<THREE.Mesh>(null);
  const dot = useRef<THREE.Mesh>(null);
  const tgt = useMemo(() => new THREE.Vector3(), []);
  useFrame((state) => {
    const m = marker.current;
    const vis = m.mode !== "off";
    [ring.current, dot.current].forEach((o) => {
      if (!o) return;
      o.visible = vis;
      if (!vis) return;
      o.position.copy(m.pos).addScaledVector(m.normal, 0.06);
      tgt.copy(o.position).add(m.normal);
      o.lookAt(tgt);
    });
    if (ring.current) (ring.current.material as THREE.MeshBasicMaterial).color.copy(SCENE_THEME.light ? COLORS.reticleLight : COLORS.reticleDark);
    if (ring.current && vis) {
      const t = state.clock.elapsedTime;
      const base = m.mode === "focus" ? 1 + 0.25 * Math.sin(t * 3) : 0.8;
      ring.current.scale.setScalar(base);
    }
  });
  return (
    <>
      <mesh ref={ring} visible={false} renderOrder={20}>
        <ringGeometry args={[0.42, 0.52, 48]} />
        <meshBasicMaterial color="#f2f0e7" transparent opacity={0.95} depthTest={false} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh ref={dot} visible={false} renderOrder={20}>
        <circleGeometry args={[0.1, 20]} />
        <meshBasicMaterial color="#cbb99f" depthTest={false} depthWrite={false} toneMapped={false} />
      </mesh>
    </>
  );
}

function PickProvider({
  progress,
  focus,
  free,
  api,
  children,
}: {
  progress: ProgressRef;
  focus: FocusRef;
  free: FreeRef;
  api: SceneApi;
  children: React.ReactNode;
}) {
  const marker = useRef<Marker>({ pos: new THREE.Vector3(), normal: new THREE.Vector3(0, 1, 0), mode: "off" });
  const focusMarker = useRef<{ pos: THREE.Vector3; normal: THREE.Vector3 } | null>(null);
  const hoverKey = useRef<string | null>(null);
  const { gl } = useThree();

  const value = useMemo<PickApi>(
    () => ({
      allowed: () => progress.current > PICK_RANGE[0] && progress.current < PICK_RANGE[1],
      dragging: () => free.current.dragging,
      select: (hit, pose, point, normal) => {
        focus.current = pose;
        focusMarker.current = { pos: point, normal };
        marker.current.pos.copy(point);
        marker.current.normal.copy(normal);
        marker.current.mode = "focus";
        api.pick(hit);
      },
      hoverOn: (key, hit, x, y, point, normal) => {
        hoverKey.current = key;
        if (!focus.current) {
          marker.current.pos.copy(point);
          marker.current.normal.copy(normal);
          marker.current.mode = "hover";
        }
        gl.domElement.style.cursor = "pointer";
        api.hover(hoverLabel(hit), x, y);
      },
      hoverOff: (key) => {
        if (hoverKey.current !== key) return;
        hoverKey.current = null;
        if (!focus.current) marker.current.mode = "off";
        gl.domElement.style.cursor = "";
        api.hover(null, 0, 0);
      },
    }),
    [api, focus, free, gl, progress]
  );

  // Keep the marker in sync when the inspection is closed from the DOM, or picking is not allowed.
  // While the page scrolls the camera moves, so a hover point would drift: drop it.
  const lastP = useRef(progress.current);
  useFrame(() => {
    // Same while the free view is dragged
    if ((Math.abs(progress.current - lastP.current) > 1e-4 || free.current.dragging) && hoverKey.current) {
      hoverKey.current = null;
      if (marker.current.mode === "hover") marker.current.mode = "off";
      if (!free.current.dragging) gl.domElement.style.cursor = "";
      api.hover(null, 0, 0);
    }
    lastP.current = progress.current;
    if (!focus.current && marker.current.mode === "focus") marker.current.mode = hoverKey.current ? "hover" : "off";
    if (focus.current && focusMarker.current) {
      marker.current.pos.copy(focusMarker.current.pos);
      marker.current.normal.copy(focusMarker.current.normal);
      marker.current.mode = "focus";
    }
    if (!value.allowed() && marker.current.mode === "hover") {
      marker.current.mode = "off";
      gl.domElement.style.cursor = "";
    }
  });

  return (
    <PickCtx.Provider value={value}>
      {children}
      <Reticle marker={marker} />
    </PickCtx.Provider>
  );
}
/* ------------------------------------------------------------------ */
/* Atmosphere: sky, fog, lights, environment                           */
/* ------------------------------------------------------------------ */

function Atmosphere({ progress }: { progress: ProgressRef }) {
  const { scene, gl } = useThree();
  const hemi = useRef<THREE.HemisphereLight>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const moon = useRef<THREE.DirectionalLight>(null);
  const sky = useMemo(() => COLORS.nightSky.clone(), []);

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.background = sky;
    scene.fog = new THREE.Fog(sky.getHex(), 120, 420);
    return () => {
      env.dispose();
      pmrem.dispose();
      scene.environment = null;
      scene.fog = null;
    };
  }, [gl, scene, sky]);

  useFrame(() => {
    const p = progress.current;
    const dawn = easeInOut(seg(p, 0.84, 0.97));
    const L = SCENE_THEME.light;
    COLORS.line.copy(L ? COLORS.ink : COLORS.lineDark);
    sky.copy(L ? COLORS.paperSky : COLORS.nightSky).lerp(COLORS.dawnSky, dawn);
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.copy(sky);
      scene.fog.near = THREE.MathUtils.lerp(110, 140, dawn);
      scene.fog.far = THREE.MathUtils.lerp(380, 520, dawn);
    }
    scene.environmentIntensity = THREE.MathUtils.lerp(0.18, 0.75, dawn);
    if (hemi.current) {
      hemi.current.intensity = THREE.MathUtils.lerp(L ? 1.0 : 0.35, 1.1, dawn);
    }
    if (sun.current) {
      sun.current.intensity = THREE.MathUtils.lerp(0, 2.8, dawn);
      // Low morning sun from the east-south-east, as in the render
      sun.current.position.set(THREE.MathUtils.lerp(140, 90, dawn), THREE.MathUtils.lerp(10, 55, dawn), 60);
    }
    if (moon.current) {
      moon.current.intensity = THREE.MathUtils.lerp(L ? 1.6 : 1.1, 0.0, dawn);
    }
  });

  return (
    <>
      <hemisphereLight ref={hemi} args={["#c8d6dc", "#2a2c24", 0.35]} />
      <directionalLight ref={moon} position={[-60, 80, 50]} color="#9fb3c4" intensity={1.1} />
      <directionalLight
        ref={sun}
        position={[140, 10, 60]}
        color="#ffe0b5"
        intensity={0}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-70}
        shadow-camera-right={70}
        shadow-camera-top={40}
        shadow-camera-bottom={-40}
        shadow-camera-near={10}
        shadow-camera-far={300}
        shadow-bias={-0.0004}
      />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Ground, plans and dust                                              */
/* ------------------------------------------------------------------ */

function Ground({ progress }: { progress: ProgressRef }) {
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(() => {
    const dawn = easeInOut(seg(progress.current, 0.84, 0.97));
    mat.current?.color.copy(SCENE_THEME.light ? COLORS.paperGround : COLORS.nightGround).lerp(COLORS.dawnGround, dawn);
  });
  return (
    <mesh rotation-x={-Math.PI / 2} receiveShadow>
      <circleGeometry args={[400, 64]} />
      <meshStandardMaterial ref={mat} color={COLORS.nightGround} roughness={1} />
    </mesh>
  );
}

function PlanOnGround({ progress }: { progress: ProgressRef }) {
  const [lines, rdc] = useTexture(["/story/plan-lines.png", "/story/plan-rdc.webp"]);
  useMemo(() => {
    rdc.colorSpace = THREE.SRGBColorSpace;
    lines.anisotropy = 8;
    rdc.anisotropy = 8;
  }, [lines, rdc]);
  const linesMat = useRef<THREE.MeshBasicMaterial>(null);
  const rdcMat = useRef<THREE.MeshBasicMaterial>(null);
  const grid = useRef<THREE.LineSegments>(null);

  const gridGeo = useMemo(() => {
    // Survey grid at the 4 m structural bay, drawn around the footprint
    const pts: number[] = [];
    for (let x = -60; x <= 60; x += 4) pts.push(x, 0.015, -24, x, 0.015, 24);
    for (let z = -24; z <= 24; z += 4) pts.push(-60, 0.015, z, 60, 0.015, z);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);

  useFrame(() => {
    const p = progress.current;
    const linesIn = easeOut(seg(p, 0.06, 0.16));
    const linesOut = seg(p, 0.27, 0.34);
    if (linesMat.current) {
      linesMat.current.opacity = 0.9 * linesIn * (1 - linesOut);
      // plan-lines.png is white ink: multiply to dark ink on the light theme
      linesMat.current.color.copy(SCENE_THEME.light ? COLORS.ink : COLORS.plasterLine);
    }
    const rdcIn = easeOut(seg(p, 0.25, 0.3));
    const rdcOut = seg(p, 0.45, 0.5);
    if (rdcMat.current) rdcMat.current.opacity = 0.85 * rdcIn * (1 - rdcOut);
    if (grid.current) {
      const gm = grid.current.material as THREE.LineBasicMaterial;
      gm.opacity = (SCENE_THEME.light ? 0.22 : 0.16) * linesIn * (1 - seg(p, 0.84, 0.92));
      gm.color.copy(COLORS.line);
    }
  });

  return (
    <>
      <lineSegments ref={grid} geometry={gridGeo}>
        <lineBasicMaterial color={COLORS.line} transparent opacity={0} depthWrite={false} />
      </lineSegments>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, 0]}>
        <planeGeometry args={[PLAN_W_M, PLAN_H_M]} />
        <meshBasicMaterial ref={linesMat} map={lines} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, GROUND_BUILDUP + 0.02, 0]}>
        <planeGeometry args={[PLAN_W_M, PLAN_H_M]} />
        <meshBasicMaterial ref={rdcMat} map={rdc} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
    </>
  );
}

function Dust({ progress }: { progress: ProgressRef }) {
  const ref = useRef<THREE.Points>(null);
  const geo = useMemo(() => {
    const n = 900;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 200;
      arr[i * 3 + 1] = Math.random() * 40;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 120;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    return g;
  }, []);
  useFrame((state) => {
    if (!ref.current) return;
    ref.current.rotation.y = state.clock.elapsedTime * 0.006;
    const pm = ref.current.material as THREE.PointsMaterial;
    pm.opacity = 0.5 * (1 - seg(progress.current, 0.82, 0.92));
    pm.color.copy(SCENE_THEME.light ? COLORS.dustLight : COLORS.dustDark);
  });
  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial color={COLORS.dustDark.clone()} size={0.16} sizeAttenuation transparent opacity={0.5} depthWrite={false} />
    </points>
  );
}

/* ------------------------------------------------------------------ */
/* Slabs (solid + blueprint ghost)                                     */
/* ------------------------------------------------------------------ */

function GhostedPlate({
  geometry,
  y,
  progress,
  ghost,
  solid,
  color,
  emissiveAtNight = 0,
  part,
}: {
  geometry: THREE.BufferGeometry;
  y: number;
  progress: ProgressRef;
  ghost: [number, number];
  solid: [number, number];
  color: THREE.Color;
  emissiveAtNight?: number;
  part: PartId;
}) {
  const mesh = useRef<THREE.Mesh>(null);
  const pick = usePick(part);
  const lines = useRef<THREE.LineSegments>(null);
  const edges = useMemo(() => new THREE.EdgesGeometry(geometry, 30), [geometry]);
  useFrame(() => {
    const p = progress.current;
    const g = easeOut(seg(p, ghost[0], ghost[1]));
    const s = easeOut(seg(p, solid[0], solid[1]));
    if (lines.current) {
      lines.current.visible = g > 0.001;
      const lm = lines.current.material as THREE.LineBasicMaterial;
      lm.opacity = g * (1 - s * 0.85) * (1 - seg(p, 0.84, 0.95));
      lm.color.copy(COLORS.line);
    }
    if (mesh.current) {
      mesh.current.visible = s > 0.001;
      mesh.current.scale.y = Math.max(0.001, s);
      const m = mesh.current.material as THREE.MeshStandardMaterial;
      m.emissiveIntensity = emissiveAtNight * (1 - seg(p, 0.84, 0.95));
    }
  });
  return (
    <group position={[0, y, 0]}>
      <lineSegments ref={lines} geometry={edges} visible={false}>
        <lineBasicMaterial color={COLORS.line} transparent opacity={0} depthWrite={false} />
      </lineSegments>
      <mesh ref={mesh} geometry={geometry} castShadow receiveShadow visible={false} {...pick}>
        <meshStandardMaterial color={color} roughness={0.85} emissive={color} emissiveIntensity={0} />
      </mesh>
    </group>
  );
}

function Slabs({ progress }: { progress: ProgressRef }) {
  const groundGeo = useMemo(() => plateGeometry(GROUND_PLATES, GROUND_BUILDUP, 0.4), []);
  const slabGeo = useMemo(() => plateGeometry(FLOOR_PLATES, SLAB, 0.4), []);
  return (
    <>
      <GhostedPlate geometry={groundGeo} y={0} progress={progress} ghost={[0.19, 0.23]} solid={[0.22, 0.29]} color={COLORS.concrete} part="ground" />
      {Array.from({ length: LEVELS }, (_, l) => {
        const t0 = 0.3 + l * 0.05;
        return (
          <GhostedPlate
            key={l}
            geometry={slabGeo}
            y={yFloor(l) + CLEAR_HEIGHT}
            progress={progress}
            ghost={[t0 + 0.012, t0 + 0.03]}
            solid={[t0 + 0.028, t0 + 0.05]}
            color={COLORS.plaster}
            emissiveAtNight={0.04}
            part="floor"
          />
        );
      })}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Instanced elements                                                  */
/* ------------------------------------------------------------------ */

const tmpObj = new THREE.Object3D();

function useInstances(
  ref: React.RefObject<THREE.InstancedMesh | null>,
  items: Placement[],
  progress: ProgressRef,
  local: (p: number, item: Placement) => number,
  mode: "grow-y" | "pop" | "drop"
) {
  const last = useRef(-1);
  useFrame(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const p = progress.current;
    if (Math.abs(p - last.current) < 1e-5) return;
    last.current = p;
    let any = false;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const t = easeOut(local(p, it));
      if (t > 0.001) any = true;
      const k = Math.max(0.0001, t);
      tmpObj.position.set(it.x, it.y, it.z);
      tmpObj.rotation.set(0, it.ry, 0);
      if (mode === "grow-y") tmpObj.scale.set(it.sx, it.sy * k, it.sz);
      else if (mode === "pop") tmpObj.scale.set(it.sx * k, it.sy * k, it.sz);
      else {
        tmpObj.position.y = it.y + (1 - t) * 6;
        tmpObj.scale.set(it.sx * k, it.sy, it.sz * k);
      }
      tmpObj.updateMatrix();
      mesh.setMatrixAt(i, tmpObj.matrix);
    }
    mesh.visible = any;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.boundingSphere = null; // recomputed lazily by the next raycast
    mesh.boundingBox = null;
  });
}

const unitBoxBottom = (() => {
  const g = new THREE.BoxGeometry(1, 1, 1);
  g.translate(0, 0.5, 0);
  return g;
})();

function Columns({ progress }: { progress: ProgressRef }) {
  const items = useMemo(columnPlacements, []);
  const ref = useRef<THREE.InstancedMesh>(null);
  useInstances(ref, items, progress, (p, it) => stagger(seg(p, 0.3 + it.level * 0.05, 0.3 + it.level * 0.05 + 0.035), it.order, 0.55), "grow-y");
  const pick = usePick("columns");
  return (
    <instancedMesh ref={ref} args={[unitBoxBottom, undefined, items.length]} castShadow visible={false} {...pick}>
      <meshStandardMaterial color="#a3a49b" roughness={0.9} />
    </instancedMesh>
  );
}

function Glazing({ progress }: { progress: ProgressRef }) {
  const items = useMemo(glazingPlacements, []);
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  useInstances(ref, items, progress, (p, it) => stagger(seg(p, 0.58 + it.level * 0.012, 0.66 + it.level * 0.012), it.order, 0.7), "pop");
  const frames = useRef<THREE.InstancedMesh>(null);
  const frameItems = useMemo(
    () => items.map((it) => ({ ...it, sx: it.sx + 0.12, sy: it.sy + 0.12, z: it.z - (Math.cos(it.ry) > 0 ? 0.01 : -0.01) })),
    [items]
  );
  useInstances(frames, frameItems, progress, (p, it) => stagger(seg(p, 0.58 + it.level * 0.012, 0.66 + it.level * 0.012), it.order, 0.7), "pop");
  const typeOf = useCallback(
    (e: ThreeEvent<PointerEvent | MouseEvent>) => ({ glazing: (e.instanceId !== undefined ? items[e.instanceId]?.type : "F1") as GlazingCode }),
    [items]
  );
  const pick = usePick("glazing", typeOf);
  return (
    <>
      <instancedMesh ref={frames} args={[geo, undefined, frameItems.length]} visible={false} {...pick}>
        <meshStandardMaterial color="#f4f3ee" roughness={0.5} side={THREE.DoubleSide} />
      </instancedMesh>
      <instancedMesh ref={ref} args={[geo, undefined, items.length]} visible={false} {...pick}>
        <meshPhysicalMaterial color="#1f3442" metalness={0.2} roughness={0.06} envMapIntensity={1.6} clearcoat={1} side={THREE.DoubleSide} />
      </instancedMesh>
    </>
  );
}

function Louvers({ progress }: { progress: ProgressRef }) {
  const items = useMemo(louverPlacements, []);
  const ref = useRef<THREE.InstancedMesh>(null);
  useInstances(ref, items, progress, (p, it) => stagger(seg(p, 0.78 + it.level * 0.015, 0.865 + it.level * 0.015), it.order, 0.75), "grow-y");
  const pick = usePick("louvers");
  return (
    <instancedMesh ref={ref} args={[unitBoxBottom, undefined, items.length]} castShadow visible={false} {...pick}>
      <meshStandardMaterial color="#a8875e" roughness={0.65} />
    </instancedMesh>
  );
}

function Collectors({ progress }: { progress: ProgressRef }) {
  const items = useMemo(collectorPlacements, []);
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => {
    const g = new THREE.BoxGeometry(1, 1, 1);
    g.rotateX(-THREE.MathUtils.degToRad(34.65)); // tilt = site latitude, facing south
    return g;
  }, []);
  useInstances(ref, items, progress, (p, it) => stagger(seg(p, 0.745, 0.78), it.order, 0.5), "drop");
  const pick = usePick("collectors");
  return (
    <instancedMesh ref={ref} args={[geo, undefined, items.length]} castShadow visible={false} {...pick}>
      <meshPhysicalMaterial color="#17263a" metalness={0.5} roughness={0.2} clearcoat={1} />
    </instancedMesh>
  );
}

function Trees({ progress }: { progress: ProgressRef }) {
  const items = useMemo(treePlacements, []);
  const crowns = useRef<THREE.InstancedMesh>(null);
  const trunks = useRef<THREE.InstancedMesh>(null);
  const crownGeo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(2.6, 1);
    g.translate(0, 5.2, 0);
    return g;
  }, []);
  const trunkGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.18, 0.25, 3.2, 6);
    g.translate(0, 1.6, 0);
    return g;
  }, []);
  const local = (p: number, it: Placement) => stagger(seg(p, 0.87, 0.95), it.order, 0.6);
  useInstances(crowns, items, progress, local, "pop");
  useInstances(trunks, items, progress, local, "grow-y");
  return (
    <>
      <instancedMesh ref={crowns} args={[crownGeo, undefined, items.length]} castShadow visible={false}>
        <meshStandardMaterial color="#3d4a2a" roughness={0.95} flatShading />
      </instancedMesh>
      <instancedMesh ref={trunks} args={[trunkGeo, undefined, items.length]} visible={false}>
        <meshStandardMaterial color="#4a3b2c" roughness={1} />
      </instancedMesh>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Walls, stair towers, roof, track                                    */
/* ------------------------------------------------------------------ */

function Walls({ progress }: { progress: ProgressRef }) {
  const geos = useMemo(
    () => Array.from({ length: LEVELS }, (_, l) => plateGeometry(l === 0 ? GROUND_PLATES : FLOOR_PLATES, CLEAR_HEIGHT, -0.02)),
    []
  );
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const color = useMemo(() => new THREE.Color(), []);
  const pick = usePick("walls");
  useFrame(() => {
    const p = progress.current;
    const render = easeInOut(seg(p, 0.535, 0.585));
    color.copy(COLORS.brick).lerp(COLORS.plaster, render);
    meshes.current.forEach((m, l) => {
      if (!m) return;
      const t = easeOut(seg(p, 0.46 + l * 0.025, 0.505 + l * 0.025));
      m.visible = t > 0.001;
      m.scale.y = Math.max(0.001, t);
      (m.material as THREE.MeshStandardMaterial).color.copy(color);
    });
  });
  return (
    <>
      {geos.map((g, l) => (
        <mesh key={l} ref={(m) => (meshes.current[l] = m)} geometry={g} position={[0, yFloor(l), 0]} castShadow receiveShadow visible={false} {...pick}>
          <meshStandardMaterial color={COLORS.brick} roughness={0.92} />
        </mesh>
      ))}
    </>
  );
}

function StairTowers({ progress }: { progress: ProgressRef }) {
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const h = ROOF_Y + 1.4;
  const pick = usePick("stairs");
  useFrame(() => {
    const t = easeOut(seg(progress.current, 0.48, 0.56));
    refs.current.forEach((m) => {
      if (!m) return;
      m.visible = t > 0.001;
      m.scale.y = Math.max(0.001, t);
    });
  });
  return (
    <>
      {STAIR_TOWERS.map((s, i) => (
        <mesh key={i} ref={(m) => (refs.current[i] = m)} position={[s.x, 0, s.z]} castShadow visible={false} {...pick}>
          <cylinderGeometry args={[s.r, s.r * 1.08, h, 40, 1]} />
          <meshStandardMaterial color={COLORS.plaster} roughness={0.8} />
        </mesh>
      ))}
    </>
  );
}

function Roof({ progress }: { progress: ProgressRef }) {
  const insulGeo = useMemo(() => plateGeometry(FLOOR_PLATES, 0.08, -0.25), []);
  const protGeo = useMemo(() => plateGeometry(FLOOR_PLATES, 0.06, -0.25), []);
  const parapetGeo = useMemo(() => {
    const outer = roundedRectShape(MAIN, 0.4);
    const inner = roundedRectShape({ ...MAIN, r: Math.max(0.5, MAIN.r - 0.25) }, 0.15);
    outer.holes.push(new THREE.Path(inner.getPoints(40).reverse()));
    const g = new THREE.ExtrudeGeometry(outer, { depth: 0.9, curveSegments: 12, ...NO_BEVEL });
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const insul = useRef<THREE.Mesh>(null);
  const prot = useRef<THREE.Mesh>(null);
  const parapet = useRef<THREE.Mesh>(null);
  const pick = usePick("roof");
  useFrame(() => {
    const p = progress.current;
    const a = easeOut(seg(p, 0.68, 0.71));
    const b = easeOut(seg(p, 0.705, 0.735));
    const c = easeOut(seg(p, 0.725, 0.76));
    if (insul.current) {
      insul.current.visible = a > 0.001 && b < 0.999;
      insul.current.scale.set(1, Math.max(0.001, a), 1);
    }
    if (prot.current) {
      prot.current.visible = b > 0.001;
      const m = prot.current.material as THREE.MeshStandardMaterial;
      m.opacity = b;
      m.transparent = b < 1;
    }
    if (parapet.current) {
      parapet.current.visible = c > 0.001;
      parapet.current.scale.y = Math.max(0.001, c);
    }
  });
  return (
    <group position={[0, ROOF_Y, 0]}>
      <mesh ref={insul} geometry={insulGeo} visible={false} {...pick}>
        <meshStandardMaterial color="#d6bf74" roughness={0.9} />
      </mesh>
      <mesh ref={prot} geometry={protGeo} position={[0, 0.06, 0]} receiveShadow visible={false} {...pick}>
        <meshStandardMaterial color="#9b9c94" roughness={1} />
      </mesh>
      <mesh ref={parapet} geometry={parapetGeo} castShadow visible={false} {...pick}>
        <meshStandardMaterial color={COLORS.plaster} roughness={0.8} />
      </mesh>
    </group>
  );
}

function Track({ progress }: { progress: ProgressRef }) {
  const geo = useMemo(() => {
    const curve = trackCurve();
    const pts = curve.getSpacedPoints(160);
    const width = 3.4;
    const pos: number[] = [];
    const idx: number[] = [];
    const tangent = new THREE.Vector3();
    pts.forEach((pt, i) => {
      curve.getTangentAt(i / (pts.length - 1), tangent);
      const nx = -tangent.z;
      const nz = tangent.x;
      pos.push(pt.x + (nx * width) / 2, 0.04, pt.z + (nz * width) / 2, pt.x - (nx * width) / 2, 0.04, pt.z - (nz * width) / 2);
      if (i < pts.length - 1) {
        const a = i * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, []);
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(() => {
    const t = easeOut(seg(progress.current, 0.87, 0.93));
    if (mat.current) {
      mat.current.opacity = t;
      mat.current.visible = t > 0.001;
    }
  });
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial ref={mat} color="#337a9d" roughness={0.8} transparent opacity={0} side={THREE.DoubleSide} />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */

function Scene({ progress, focus, free, api }: { progress: ProgressRef; focus: FocusRef; free: FreeRef; api: SceneApi }) {
  return (
    <PickProvider progress={progress} focus={focus} free={free} api={api}>
      <CameraRig progress={progress} focus={focus} free={free} />
      <FreeControls free={free} focus={focus} />
      <Atmosphere progress={progress} />
      <Ground progress={progress} />
      <PlanOnGround progress={progress} />
      <Dust progress={progress} />
      <Slabs progress={progress} />
      <Columns progress={progress} />
      <Walls progress={progress} />
      <StairTowers progress={progress} />
      <Glazing progress={progress} />
      <Roof progress={progress} />
      <Collectors progress={progress} />
      <Louvers progress={progress} />
      <Trees progress={progress} />
      <Track progress={progress} />
    </PickProvider>
  );
}

function BuildingScene({
  progress,
  active,
  focus,
  free,
  api,
  light,
}: {
  progress: ProgressRef;
  active: boolean;
  focus: FocusRef;
  free: FreeRef;
  api: SceneApi;
  light: boolean;
}) {
  SCENE_THEME.light = light;
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={[1, 1.75]}
      shadows
      camera={{ fov: 34, near: 0.5, far: 900, position: [0, 170, 2] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.0;
      }}
      onPointerMissed={() => !free.current.dragging && api.miss()}
    >
      <Scene progress={progress} focus={focus} free={free} api={api} />
    </Canvas>
  );
}

export default memo(BuildingScene);