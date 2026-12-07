import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PHASES, phaseAt } from "./phases";
import { partDetail, type PartHit } from "./parts";
import { PRESETS, createFreeView, goToPreset, zoomBy, type PresetId } from "./freeView";
import { PartPanel } from "./PartPanel";
import type { FocusPose, SceneApi } from "./BuildingScene";
import { ProvenanceMark } from "../ui/Provenance";
import { useIsLight } from "../lib/theme";
import BeforeAfter from "./BeforeAfter";
import { ScrollTrigger, lockScroll, scrollToEl, scrollToY } from "../lib/scroll";
import type { FullSimulationOutput, SimulationParams } from "../engine/thermalEngine";

const BuildingScene = lazy(() => import("./BuildingScene"));

/* Residence position on the site plan image (site-map.webp, 1400 x 750 px) */
const SITE_RATIO = 1400 / 750;
const RESIDENCE = { x: 785 / 1400, y: 68 / 750 };

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Phases during which the model can be clicked (after the plan is drawn, before the render) */
const INSPECTABLE = (i: number) => i >= 2 && i <= 8;
/** Scroll progress where the 3D model starts handing over to the architect's render. */
const RENDER_START = 0.935;
/** Scroll progress where the render is settled and the before/after slider appears. */
const FINALE_ON = 0.985;

export function BuildStory({ sim, params, tMin }: { sim: FullSimulationOutput | null; params: SimulationParams; tMin: number }) {
  const trackRef = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const focus = useRef<FocusPose | null>(null);
  const free = useRef(createFreeView());
  const [freeOn, setFreeOn] = useState(false);
  const [preset, setPreset] = useState<PresetId | null>(null);
  const [phase, setPhase] = useState(0);
  // True once the finale wipe to the architect's render starts: the 3D model is gone, so no free view
  const [pastModel, setPastModel] = useState(false);
  // True once the render is fully on screen: the before/after slider takes over
  const [finaleOn, setFinaleOn] = useState(false);
  const [active, setActive] = useState(true);
  const [collapsed, setCollapsed] = useState(false);
  const [showDoc, setShowDoc] = useState(false);
  const [inspect, setInspect] = useState<PartHit | null>(null);
  const inspectRef = useRef<PartHit | null>(null);
  inspectRef.current = inspect;

  const siteRef = useRef<HTMLImageElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const renderRef = useRef<HTMLDivElement>(null);
  const renderEdgeRef = useRef<HTMLDivElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const finaleRef = useRef<HTMLDivElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<string | null>(null);
  const light = useIsLight();

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    const paint = (p: number) => {
      // Opening: real site plan zooms onto the residence footprint, then hands over to 3D
      const site = siteRef.current;
      if (site) {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const w = Math.max(vw, vh * SITE_RATIO) * 1.02;
        const h = w / SITE_RATIO;
        const z = ease(seg(p, 0.015, 0.1));
        const s = 1 + z * 5.2;
        const px = (RESIDENCE.x - 0.5) * w;
        const py = (RESIDENCE.y - 0.5) * h;
        site.style.width = `${w}px`;
        site.style.height = `${h}px`;
        site.style.transform = `translate(-50%, -50%) translate(${-px * s * z}px, ${-py * s * z}px) scale(${s})`;
        site.style.opacity = String(1 - seg(p, 0.075, 0.11));
      }
      if (introRef.current) {
        const t = seg(p, 0.0, 0.04);
        introRef.current.style.opacity = String(1 - t);
        introRef.current.style.transform = `translateY(${-t * 40}px)`;
      }
      if (hintRef.current) hintRef.current.style.opacity = String(1 - seg(p, 0.0, 0.015));
      if (hudRef.current) hudRef.current.style.opacity = String(seg(p, 0.03, 0.07) * (1 - seg(p, 0.955, 0.98)));

      // Finale: wipe from the 3D model to the architect's render
      const r = ease(seg(p, RENDER_START, 0.99));
      if (renderRef.current) {
        renderRef.current.style.clipPath = `inset(0 ${100 - r * 100}% 0 0)`;
        const img = renderRef.current.firstElementChild as HTMLElement | null;
        if (img) img.style.transform = `scale(${1.08 - r * 0.08})`;
      }
      if (renderEdgeRef.current) {
        renderEdgeRef.current.style.left = `${r * 100}%`;
        renderEdgeRef.current.style.opacity = r > 0.001 && r < 0.999 ? "1" : "0";
      }
      if (finaleRef.current) {
        const f = seg(p, 0.975, 1);
        finaleRef.current.style.opacity = String(f);
        finaleRef.current.style.transform = `translateY(${(1 - f) * 24}px)`;
      }
      const pct = Math.round(seg(p, 0.1, 0.99) * 100);
      if (pctRef.current) pctRef.current.textContent = String(pct);
      if (barRef.current) barRef.current.style.transform = `scaleX(${pct / 100})`;
    };

    const st = ScrollTrigger.create({
      trigger: el,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        progress.current = self.progress;
        paint(self.progress);
        setPhase(phaseAt(self.progress));
        setPastModel(self.progress >= RENDER_START);
        setFinaleOn(self.progress >= FINALE_ON);
      },
      onRefresh: (self) => paint(self.progress),
    });
    paint(0);
    const onResize = () => paint(progress.current);
    window.addEventListener("resize", onResize);

    const io = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), { rootMargin: "100px" });
    io.observe(el);
    return () => {
      st.kill();
      io.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, []);

  /* ---------------- Inspection ---------------- */

  const close = useCallback(() => {
    focus.current = null;
    setInspect(null);
    lockScroll(free.current.active);
  }, []);

  const api = useMemo<SceneApi>(
    () => ({
      pick: (hit) => {
        setInspect(hit);
        lockScroll(true);
      },
      hover: (label, x, y) => {
        const el = tipRef.current;
        if (el && label) {
          el.style.transform = `translate(${x + 16}px, ${y + 14}px)`;
        }
        setTip((prev) => (prev === label ? prev : label));
      },
      miss: () => {
        if (inspectRef.current) close();
      },
    }),
    [close]
  );

  useEffect(() => {
    if (!inspect) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    let wheelAccum = 0;
    const onWheel = (e: WheelEvent) => {
      // Ignore wheel events over the panel itself (it can scroll its own content)
      if ((e.target as HTMLElement).closest("[role=dialog]")) return;
      wheelAccum += Math.abs(e.deltaY);
      if (wheelAccum > 60) close();
    };
    let touchY: number | null = null;
    const onTouchStart = (e: TouchEvent) => (touchY = e.touches[0].clientY);
    const onTouchMove = (e: TouchEvent) => {
      if ((e.target as HTMLElement).closest("[role=dialog]")) return;
      if (touchY !== null && Math.abs(e.touches[0].clientY - touchY) > 40) close();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
    };
  }, [inspect, close]);

  // Never leave the page locked if the component unmounts mid-inspection
  useEffect(() => () => lockScroll(false), []);

  const detail = useMemo(() => (inspect ? partDetail(inspect, { sim, params, tMin }) : null), [inspect, sim, params, tMin]);

  const onAction = (target: string) => {
    close();
    window.setTimeout(() => scrollToEl(target), 30);
  };

  const enterFree = () => {
    if (inspectRef.current) close();
    free.current.active = true;
    free.current.needsInit = true;
    lockScroll(true);
    setPreset(null);
    setFreeOn(true);
  };
  const exitFree = useCallback(() => {
    free.current.active = false;
    free.current.dragging = false;
    if (!inspectRef.current) lockScroll(false);
    setFreeOn(false);
  }, []);
  const applyPreset = (id: PresetId) => {
    if (inspectRef.current) close();
    goToPreset(free.current, id);
    setPreset(id);
  };

  // Escape leaves the free view (when no part is open; the part panel handles its own Escape)
  useEffect(() => {
    if (!freeOn) return;
    const onKey = (e: KeyboardEvent) => {
      if (inspectRef.current) return;
      if (e.key === "Escape") exitFree();
      else if (e.key === "+" || e.key === "=") zoomBy(free.current, 0.85);
      else if (e.key === "-") zoomBy(free.current, 1.18);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [freeOn, exitFree]);

  const goTo = (i: number) => {
    if (free.current.active) exitFree();
    const el = trackRef.current;
    if (!el) return;
    if (inspectRef.current) close();
    const top = el.getBoundingClientRect().top + window.scrollY;
    const span = el.offsetHeight - window.innerHeight;
    const target = i === PHASES.length - 1 ? 0.995 : PHASES[i].start + (PHASES[i].end - PHASES[i].start) * 0.7;
    window.setTimeout(() => scrollToY(top + span * target), 0);
  };

  const current = PHASES[phase];

  return (
    <section ref={trackRef} id="construction" aria-label="Construction du bâtiment, phase par phase" className="relative" style={{ height: "1100vh" }}>
      <div className="sticky top-0 h-dvh w-full overflow-hidden bg-night">
        {/* 3D model */}
        <div className="absolute inset-0">
          <Suspense fallback={null}>
            <BuildingScene progress={progress} active={active} focus={focus} free={free} api={api} light={light} />
          </Suspense>
        </div>

        {/* Real site plan: inverted to light lines at night, printed as-is on the light theme */}
        <img
          ref={siteRef}
          src="/story/site-focus.webp"
          alt="Plan de masse du complexe sportif de l'UMP, la résidence en bleu au nord"
          // Theme look via classes only: opacity/transform/size are owned by paint(), so React must not write
          // any inline style here, or a theme switch resets the opacity and the plan reappears over the model
          className={`pointer-events-none absolute left-1/2 top-1/2 max-w-none select-none will-change-transform ${
            light ? "mix-blend-multiply" : "invert hue-rotate-180 brightness-90 contrast-110 mix-blend-screen"
          }`}
          draggable={false}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: "radial-gradient(120% 80% at 50% 40%, transparent 40%, color-mix(in oklab, var(--color-night) 85%, transparent) 100%)" }}
        />

        {/* Architect's render, revealed at the end */}
        <div ref={renderRef} className="pointer-events-none absolute inset-0 overflow-hidden" style={{ clipPath: "inset(0 100% 0 0)" }}>
          <img
            src="/plans/hero-render.webp"
            alt="Perspective de l'architecte : la résidence achevée, façade sud et ses lamelles bois"
            className="h-full w-full object-cover"
            style={{ objectPosition: "38% 50%" }}
          />
          <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(17,19,12,0.82) 0%, rgba(17,19,12,0.15) 40%, transparent 65%)" }} />
        </div>
        <div ref={renderEdgeRef} className="pointer-events-none absolute inset-y-0 w-px bg-plaster opacity-0" style={{ left: 0 }} />

        {/* Opening title */}
        <div ref={introRef} className="pointer-events-none absolute inset-x-0 bottom-0 px-6 pb-24 md:px-12 md:pb-16">
          <h1 className="display text-[clamp(3rem,10.5vw,11.5rem)] text-paper">
            Résidanat
            <br />
            UMP Oujda
          </h1>
          <div className="mt-8 grid max-w-6xl gap-6 md:grid-cols-[1fr_auto] md:items-end">
            <p className="max-w-[46ch] text-[17px] leading-relaxed text-soft">
              Simulation énergétique d'une résidence universitaire qui n'existe pas encore. Faites défiler : le bâtiment se monte à partir de ses
              plans, puis la page simule son année, heure par heure.
            </p>
            <p className="num text-sm text-mute md:text-right">
              Bâtiment Résidanat — Phase conception
              <br />
              R+2, 100 chambres, 3 905 m²
            </p>
          </div>
        </div>
        <div ref={hintRef} className="pointer-events-none absolute bottom-6 right-6 flex items-center gap-3 text-sm text-soft md:right-12">
          <span>Défiler pour construire</span>
          <span className="relative block h-10 w-px overflow-hidden bg-rule">
            <span className="absolute inset-x-0 top-0 h-1/2 animate-[drip_1.8s_ease-in-out_infinite] bg-timber-hi" />
          </span>
        </div>

        {/* HUD: the container lets pointer events through to the 3D model; only its controls catch them */}
        <div ref={hudRef} className="pointer-events-none absolute inset-0 opacity-0">
          <div
            className="absolute inset-y-0 left-0 hidden w-[20rem] md:block"
            style={{ background: "linear-gradient(to right, color-mix(in oklab, var(--color-night) 70%, transparent), color-mix(in oklab, var(--color-night) 30%, transparent) 55%, transparent)" }}
          />

          {/* Phase rail */}
          <nav aria-label="Phases de construction" className="pointer-events-auto absolute left-6 top-1/2 hidden -translate-y-1/2 md:block md:left-10">
            <ol className="space-y-0.5">
              {PHASES.map((ph, i) => (
                <li key={ph.id}>
                  <button
                    onClick={() => goTo(i)}
                    className={`group flex items-center gap-3 py-1 text-left text-[13px] transition-colors ${i === phase ? "text-paper" : i < phase ? "text-soft hover:text-paper" : "text-mute hover:text-soft"}`}
                    aria-current={i === phase ? "step" : undefined}
                  >
                    <span className="num w-5 text-[11px] text-mute">{String(i + 1).padStart(2, "0")}</span>
                    <span className={`h-px transition-all duration-500 ${i === phase ? "w-8 bg-timber-hi" : "w-3 bg-rule-strong group-hover:w-5"}`} />
                    <span>{ph.name}</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>

          {/* Progress */}
          <div className="absolute bottom-6 left-6 md:bottom-10 md:left-10">
            <div className="flex items-baseline gap-2">
              <span ref={pctRef} className="num display-tight text-5xl text-paper md:text-6xl">
                0
              </span>
              <span className="text-sm text-soft">% du chantier</span>
            </div>
            <div className="mt-3 h-px w-44 bg-rule">
              <div ref={barRef} className="h-px origin-left bg-timber-hi" style={{ transform: "scaleX(0)" }} />
            </div>
            <p className="num mt-3 hidden text-xs text-mute md:block">34° 39′ 02″ N  1° 54′ 33″ O  ·  613 m</p>
          </div>

          {/* Side panel: phase summary, or the inspected part */}
          <div className="absolute inset-x-3 bottom-24 flex max-h-[52dvh] flex-col justify-end md:inset-x-auto md:bottom-8 md:right-8 md:top-20 md:max-h-none md:w-[360px]">
            {detail ? (
              <PartPanel detail={detail} onClose={close} onAction={onAction} />
            ) : freeOn ? null : (
              <article key={current.id} aria-live="polite" className="panel-in pointer-events-auto max-h-full overflow-y-auto rounded-[3px] border border-rule bg-night/80 p-4 backdrop-blur-md md:p-5">
                <div className="flex items-start justify-between gap-3">
                  <p className="num text-xs text-timber-hi">
                    Phase {String(phase + 1).padStart(2, "0")} sur {PHASES.length}
                  </p>
                  <button
                    onClick={() => setCollapsed((v) => !v)}
                    aria-expanded={!collapsed}
                    className="-mr-1 -mt-1 flex h-7 items-center gap-1 rounded-full px-2 text-[12px] text-soft hover:bg-night-3 hover:text-paper"
                  >
                    {collapsed ? "Détails" : "Réduire"}
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" className={collapsed ? "" : "rotate-180"}>
                      <path d="M6 15l6-6 6 6" />
                    </svg>
                  </button>
                </div>
                <h2 className="display-tight mt-1.5 text-[22px] text-paper md:text-[26px]">{current.title}</h2>
                {!collapsed && (
                  <>
                    <p className="mt-2.5 hidden text-[14px] leading-relaxed text-soft md:block">{current.body}</p>
                    <dl className="mt-3 divide-y divide-rule border-y border-rule">
                      {current.facts.map((f) => (
                        <div key={f.label} className="flex items-baseline justify-between gap-4 py-1.5">
                          <dt className="flex items-center gap-2 text-[13px] text-soft">
                            <ProvenanceMark kind={f.source} />
                            {f.label}
                          </dt>
                          <dd className="num shrink-0 text-right text-[14.5px] text-paper">
                            {f.value}
                            {f.unit && <span className="ml-1 text-xs text-mute">{f.unit}</span>}
                          </dd>
                        </div>
                      ))}
                    </dl>
                    {current.doc && current.id !== "done" && (
                      <div className="mt-3 hidden md:block">
                        <button onClick={() => setShowDoc((v) => !v)} aria-expanded={showDoc} className="text-[12.5px] text-soft underline-offset-4 hover:text-paper hover:underline">
                          {showDoc ? "Masquer la planche" : `Voir la planche : ${current.doc.caption}`}
                        </button>
                        {showDoc && (
                          <figure className="mt-2 overflow-hidden rounded-[2px] bg-plaster p-2">
                            <img src={current.doc.src} alt={current.doc.caption} className="max-h-28 w-full object-contain" />
                          </figure>
                        )}
                      </div>
                    )}
                  </>
                )}
                {INSPECTABLE(phase) && (
                  <p className="mt-3 flex items-center gap-2 text-[12.5px] text-timber-hi">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M9 3v4M3 9h4M5.6 5.6l2.5 2.5M13 13l7.5 3-3 1.5-1.5 3z" />
                    </svg>
                    Cliquez sur une partie du bâtiment pour l'examiner
                  </p>
                )}
              </article>
            )}
          </div>
        </div>

        {/* Free view: toggle and toolbar (DOM buttons, outside the canvas, so they never reach the 3D picking) */}
        {INSPECTABLE(phase) && !pastModel && (
          <div className="pointer-events-none absolute inset-x-0 top-[4.5rem] flex justify-center px-3 md:top-auto md:bottom-8 md:right-[400px] md:justify-center">
            {!freeOn ? (
              <button
                onClick={enterFree}
                className="pointer-events-auto flex items-center gap-2 rounded-full border border-rule-strong bg-night/85 px-4 py-2 text-[13px] text-paper backdrop-blur-md transition-colors hover:border-timber-hi"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" />
                  <path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" />
                </svg>
                Tourner autour du bâtiment
              </button>
            ) : (
              <div
                role="toolbar"
                aria-label="Vue libre du bâtiment"
                className="panel-in pointer-events-auto flex max-w-full flex-col items-center gap-2 rounded-[3px] border border-rule-strong bg-night/90 p-2 backdrop-blur-md"
              >
                <div className="flex flex-wrap items-center justify-center gap-1">
                  {PRESETS.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => applyPreset(p.id)}
                      aria-pressed={preset === p.id}
                      className={`rounded-full px-3 py-1.5 text-[12.5px] transition-colors ${preset === p.id ? "bg-paper text-night" : "text-soft hover:bg-night-3 hover:text-paper"}`}
                    >
                      {p.label}
                    </button>
                  ))}
                  <span className="mx-1 h-5 w-px bg-rule" aria-hidden="true" />
                  <button onClick={() => zoomBy(free.current, 0.8)} aria-label="Rapprocher" className="flex h-8 w-8 items-center justify-center rounded-full text-soft hover:bg-night-3 hover:text-paper">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
                  </button>
                  <button onClick={() => zoomBy(free.current, 1.25)} aria-label="Éloigner" className="flex h-8 w-8 items-center justify-center rounded-full text-soft hover:bg-night-3 hover:text-paper">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M5 12h14" /></svg>
                  </button>
                  <span className="mx-1 h-5 w-px bg-rule" aria-hidden="true" />
                  <button onClick={exitFree} className="rounded-full bg-timber-hi px-3.5 py-1.5 text-[12.5px] font-medium text-night hover:bg-plaster">
                    Reprendre la visite
                  </button>
                </div>
                <p className="hidden px-2 text-[11.5px] text-mute md:block">
                  Glisser pour tourner · clic droit ou Maj pour déplacer · molette pour zoomer · clic court sur une partie pour l'examiner
                </p>
              </div>
            )}
          </div>
        )}

        {/* Hover label that follows the pointer over the model */}
        <div
          ref={tipRef}
          className={`pointer-events-none fixed left-0 top-0 z-40 whitespace-nowrap rounded-full border border-rule-strong bg-night/90 px-3 py-1 text-[12.5px] text-paper backdrop-blur transition-opacity duration-150 ${tip && !inspect ? "opacity-100" : "opacity-0"}`}
        >
          {tip}
        </div>

        {/* Before/after: pencil sketch vs. render, once the render has settled */}
        <BeforeAfter on={finaleOn} />

        {/* Finale caption over the render */}
        <div ref={finaleRef} className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] px-6 pb-10 opacity-0 md:px-12 md:pb-14">
          <p className="text-sm text-plaster/80">Perspective de l'architecte, Cabinet Hacene Rachim</p>
          <p className="display mt-3 max-w-5xl text-[clamp(2.2rem,6vw,6.5rem)] text-plaster">Livré sur plan. Reste à savoir comment il vivra.</p>
        </div>
      </div>
    </section>
  );
}
