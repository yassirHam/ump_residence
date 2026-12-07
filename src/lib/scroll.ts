import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

let lenis: Lenis | null = null;
let blocker: ((e: Event) => void) | null = null;

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Lenis smooth scroll driven by the GSAP ticker so ScrollTrigger stays in sync. */
export function startSmoothScroll(): () => void {
  if (prefersReducedMotion()) return () => {};
  lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.9 });
  lenis.on("scroll", ScrollTrigger.update);
  const tick = (time: number) => lenis?.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  return () => {
    gsap.ticker.remove(tick);
    lenis?.destroy();
    lenis = null;
  };
}

/** Freeze page scrolling while a part of the building is being inspected. */
export function lockScroll(lock: boolean) {
  if (lenis) {
    if (lock) lenis.stop();
    else lenis.start();
  } else {
    // No Lenis (reduced motion): block wheel and touch scrolling instead of setting
    // overflow: hidden on <html>, which would turn <body> into the scroll container
    // and break the sticky story stage.
    if (lock && !blocker) {
      blocker = (e: Event) => e.preventDefault();
      window.addEventListener("wheel", blocker, { passive: false });
      window.addEventListener("touchmove", blocker, { passive: false });
    } else if (!lock && blocker) {
      window.removeEventListener("wheel", blocker);
      window.removeEventListener("touchmove", blocker);
      blocker = null;
    }
  }
}

export function scrollToY(y: number, immediate = false) {
  if (lenis) lenis.scrollTo(y, { immediate, duration: 1.6 });
  else window.scrollTo({ top: y, behavior: immediate ? "auto" : "smooth" });
}

export function scrollToEl(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  scrollToY(el.getBoundingClientRect().top + window.scrollY);
}

export { gsap, ScrollTrigger };
