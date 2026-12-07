import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BUILDING_CONSTANTS as B } from "../data/projectData";
import { CLEAR_HEIGHT, MAIN, ROOF_Y } from "./buildingModel";

/*
  Before/after at the end of the story: the engineer's pencil sketch (left of the handle)
  against the architect's render (right). The sketch is derived from the render itself
  (scripts/sketch_from_render.py), so its lines sit on the real building. Annotations are
  drawn here in the render's pixel frame (2200 x 926) and laid out exactly like the render
  <img> (object-cover, object-position 38% 50%), so they stay pinned at any viewport size.
*/

const IMG_W = 2200;
const IMG_H = 926;
const POS_X = 0.38; // must match the render's objectPosition
const START = 50; // handle position once the sketch has been revealed, in %

const fr = (v: number, d = 0) => v.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });
const LENGTH_M = MAIN.x1 - MAIN.x0;
const SUMMER_SUN = 90 - 34.65 + 23.44; // solar altitude at noon on 21 June, Oujda 34.65° N

/* Building landmarks in render pixels (front corner, floor lines, far end) */
const X_EDGE = 835;
const Y_ROOF = 185;
const Y_F2 = 325;
const Y_F1 = 455;
const Y_GROUND = 565;

type Stroke = { d: string; w?: number };
const STROKES: Stroke[] = [
  // Vertical chain: one dimension per level, then the total
  { d: `M792 ${Y_ROOF} L792 ${Y_GROUND}` },
  ...[Y_ROOF, Y_F2, Y_F1, Y_GROUND].map((y) => ({ d: `M780 ${y + 12} L804 ${y - 12} M772 ${y} L830 ${y}`, w: 2 })),
  { d: `M690 ${Y_ROOF} L690 ${Y_GROUND} M677 ${Y_ROOF + 12} L703 ${Y_ROOF - 12} M677 ${Y_GROUND + 12} L703 ${Y_GROUND - 12} M680 ${Y_ROOF} L835 ${Y_ROOF} M680 ${Y_GROUND} L790 ${Y_GROUND}`, w: 2 },
  // Length along the roof, offset above the edge, with extension lines
  { d: "M1085 158 L1592 358" },
  { d: "M1085 186 L1085 140 M1578 386 L1596 342", w: 1.6 },
  { d: "M1073 170 L1097 146 M1580 370 L1604 346", w: 2 },
  // Leader: louvres
  { d: "M1240 540 C 1215 500, 1215 450, 1240 410", w: 2 },
  { d: "M1240 410 l -14 10 m 14 -10 l 2 17", w: 2 },
  // Leader: roof
  { d: "M1420 224 C 1395 240, 1380 262, 1372 296", w: 2 },
  { d: "M1372 296 l -8 -15 m 8 15 l 12 -11", w: 2 },
  // Sun, its rays, and the noon ray of 21 June down onto the ground
  { d: "M1660 270 m -26 0 a 26 26 0 1 0 52 0 a 26 26 0 1 0 -52 0" },
  { d: "M1660 228 l0 -14 M1660 312 l0 14 M1618 270 l-14 0 M1702 270 l14 0 M1630 240 l-10 -10 M1690 300 l10 10 M1690 240 l10 -10 M1630 300 l-10 10", w: 2 },
  { d: "M1640 293 L1590 520", w: 1.6 },
  { d: "M1590 520 L1700 520 M1640 520 A 50 50 0 0 0 1601 471", w: 1.6 },
  // Title block (cartouche) on the sheet
  { d: "M1240 800 L1700 800 L1700 905 L1240 905 Z M1240 840 L1700 840 M1530 840 L1530 905" },
];

type Note = { x: number; y: number; t: string; s?: number; r?: number; a?: "start" | "middle" | "end"; b?: boolean };
const NOTES: Note[] = [
  { x: 774, y: (Y_ROOF + Y_F2) / 2 + 9, t: "R+2", a: "end", s: 25 },
  { x: 774, y: (Y_F2 + Y_F1) / 2 + 9, t: "R+1", a: "end", s: 25 },
  { x: 774, y: (Y_F1 + Y_GROUND) / 2 + 9, t: "RDC", a: "end", s: 25 },
  { x: 818, y: (Y_ROOF + Y_F2) / 2, t: fr(CLEAR_HEIGHT, 2), s: 19, r: -90, a: "middle" },
  { x: 818, y: (Y_F2 + Y_F1) / 2, t: fr(CLEAR_HEIGHT, 2), s: 19, r: -90, a: "middle" },
  { x: 818, y: (Y_F1 + Y_GROUND) / 2, t: fr(CLEAR_HEIGHT, 2), s: 19, r: -90, a: "middle" },
  { x: 674, y: (Y_ROOF + Y_GROUND) / 2, t: `${fr(B.totalHeightM, 1)} m`, s: 28, r: -90, a: "middle", b: true },
  { x: 1330, y: 238, t: `L ≈ ${fr(LENGTH_M, 0)} m (échelle estimée)`, s: 32, r: 21.5, a: "middle", b: true },
  { x: 1426, y: 214, t: `Toiture ${fr(B.roofTerraceAreaM2)} m²`, s: 24 },
  { x: 1426, y: 242, t: "isolant R = 1,75", s: 21 },
  { x: 1150, y: 572, t: "Brise-soleil : lames bois", s: 25 },
  { x: 1150, y: 602, t: `${fr(B.retainedGlazingAreaM2)} m² vitrés au total`, s: 22 },
  { x: 1650, y: 500, t: `${fr(SUMMER_SUN, 0)}°`, s: 24, b: true },
  { x: 1600, y: 550, t: "21 juin, midi", s: 19 },
  // Sheet notes, in the sky above the building
  { x: 1150, y: 96, t: "RÉSIDANAT UMP · OUJDA", s: 30, b: true },
  { x: 1150, y: 128, t: "R+2 · 100 chambres de 20 m²", s: 22 },
  { x: 1150, y: 156, t: `S réf. ${fr(B.referenceFloorAreaM2)} m² · murs R ≥ 1,60`, s: 22 },  // Cartouche
  { x: 1255, y: 830, t: "ESQUISSE DE PRINCIPE", s: 24, b: true },
  { x: 1255, y: 870, t: "Façade sud, perspective", s: 19 },
  { x: 1255, y: 895, t: "ENSA Al Hoceima", s: 19 },
  { x: 1545, y: 870, t: "Feuille 01", s: 19 },
  { x: 1545, y: 895, t: "Éch. libre", s: 19 },
];
export default function BeforeAfter({ on }: { on: boolean }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const clipRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const pos = useRef(0);
  const [drawn, setDrawn] = useState(false);
  const [box, setBox] = useState({ w: 0, h: 0, l: 0, t: 0 });

  const apply = (p: number) => {
    pos.current = Math.min(100, Math.max(0, p));
    if (clipRef.current) clipRef.current.style.clipPath = `inset(0 ${100 - pos.current}% 0 0)`;
    if (handleRef.current) {
      handleRef.current.style.left = `${pos.current}%`;
      handleRef.current.setAttribute("aria-valuenow", String(Math.round(pos.current)));
    }
  };

  // Lay the sketch out exactly like the object-cover render underneath
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const fit = () => {
      const W = el.clientWidth;
      const H = el.clientHeight;
      const s = Math.max(W / IMG_W, H / IMG_H);
      const w = IMG_W * s;
      const h = IMG_H * s;
      setBox({ w, h, l: (W - w) * POS_X, t: (H - h) * 0.5 });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Reveal: slide the handle in from the left edge the first time the finale settles; reset on leave
  useEffect(() => {
    if (!on) {
      apply(0);
      setDrawn(false);
      return;
    }
    setDrawn(true);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      apply(START);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 1100);
      apply(START * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [on]);

  // Drag anywhere on the picture. Horizontal moves drive the handle; vertical swipes still scroll the page.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || !on) return;
    let start: { x: number; y: number; id: number } | null = null;
    let dragging = false;
    const toPct = (x: number) => ((x - el.getBoundingClientRect().left) / el.clientWidth) * 100;
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      start = { x: e.clientX, y: e.clientY, id: e.pointerId };
      dragging = false;
    };
    const move = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (!dragging) {
        if (Math.abs(dx) < 5 || Math.abs(dx) < Math.abs(dy)) return;
        dragging = true;
        el.setPointerCapture(e.pointerId);
        el.style.cursor = "grabbing";
      }
      apply(toPct(e.clientX));
    };
    const up = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return;
      // A tap (no drag) jumps the handle to the pointer
      if (!dragging && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 5) apply(toPct(e.clientX));
      start = null;
      dragging = false;
      el.style.cursor = "";
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, [on]);

  const onKey = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 4;
    if (e.key === "ArrowLeft") apply(pos.current - step);
    else if (e.key === "ArrowRight") apply(pos.current + step);
    else if (e.key === "Home") apply(0);
    else if (e.key === "End") apply(100);
    else return;
    e.preventDefault();
  };

  return (
    <div
      ref={rootRef}
      className={`absolute inset-0 select-none transition-opacity duration-500 ${on ? "opacity-100" : "pointer-events-none opacity-0"}`}
      style={{ touchAction: "pan-y", cursor: on ? "ew-resize" : undefined }}
      aria-hidden={!on}
    >
      {/* Before: the sketch, clipped to the left of the handle */}
      <div ref={clipRef} className="absolute inset-0 overflow-hidden" style={{ clipPath: "inset(0 100% 0 0)" }}>
        <div className="absolute" style={{ width: box.w, height: box.h, left: box.l, top: box.t }}>
          <img src="/story/hero-sketch.webp" alt="" className="absolute inset-0 h-full w-full" draggable={false} />
          <svg
            viewBox={`0 0 ${IMG_W} ${IMG_H}`}
            className={`sketch-notes absolute inset-0 h-full w-full ${drawn ? "is-drawn" : ""}`}
            fill="none"
            stroke="#2f3b52"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {STROKES.map((s, i) => (
              <path key={i} d={s.d} strokeWidth={s.w ?? 2.6} pathLength={1} style={{ transitionDelay: `${300 + i * 70}ms` }} />
            ))}
            <g fill="#2f3b52" stroke="#efe9dc" strokeWidth={7} strokeLinejoin="round" paintOrder="stroke" style={{ fontFamily: "var(--font-hand)" }}>
              {NOTES.map((n, i) => (
                <text
                  key={i}
                  x={n.x}
                  y={n.y}
                  fontSize={n.s ?? 24}
                  fontWeight={n.b ? 700 : 400}
                  textAnchor={n.a ?? "start"}
                  transform={n.r ? `rotate(${n.r} ${n.x} ${n.y})` : undefined}
                  style={{ transitionDelay: `${700 + i * 60}ms` }}
                >
                  {n.t}
                </text>
              ))}
            </g>
          </svg>
        </div>
        {/* Keeps the finale caption readable over the paper; faded out before the title block on the right */}
        <div
          className="absolute inset-0"
          style={{
            background: "linear-gradient(to top, rgba(29,36,51,0.8) 0%, rgba(29,36,51,0.25) 32%, transparent 55%)",
            maskImage: "linear-gradient(to right, black 45%, transparent 72%)",
            WebkitMaskImage: "linear-gradient(to right, black 45%, transparent 72%)",
          }}
        />
        <span className="absolute left-4 top-20 rounded-full bg-[#2f3b52] px-3 py-1 text-[12px] font-medium tracking-wide text-[#f3eee2] md:left-12 md:top-24">
          Avant · esquisse
        </span>
      </div>
      <span
        className="pointer-events-none absolute right-4 top-20 rounded-full bg-black/45 px-3 py-1 text-[12px] font-medium tracking-wide text-white backdrop-blur md:right-12 md:top-24"
      >
        Après · rendu de l'architecte
      </span>

      {/* Handle */}
      <div
        ref={handleRef}
        role="slider"
        tabIndex={on ? 0 : -1}
        aria-label="Comparer l'esquisse et le rendu"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={0}
        aria-valuetext="Part de l'esquisse visible"
        onKeyDown={onKey}
        className="absolute inset-y-0 z-[6] w-0 outline-none"
        style={{ left: "0%" }}
      >
        <div className="absolute inset-y-0 -left-px w-[2px] bg-white/90 shadow-[0_0_12px_rgba(0,0,0,0.35)]" />
        <div className="absolute left-0 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/80 bg-black/45 text-white shadow-lg backdrop-blur-md transition-transform hover:scale-105 [[role=slider]:focus-visible_&]:ring-2 [[role=slider]:focus-visible_&]:ring-white">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 6l-6 6 6 6M15 6l6 6-6 6" />
          </svg>
        </div>
      </div>
    </div>
  );
}
