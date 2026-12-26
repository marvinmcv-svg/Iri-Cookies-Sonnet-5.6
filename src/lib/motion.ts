import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let lenis: Lenis | null = null;

/** Lenis drives the scroll, GSAP's ticker drives Lenis, ScrollTrigger follows. */
export function startSmoothScroll() {
  if (reducedMotion()) return () => {};
  const l = new Lenis({ anchors: true, prevent: (node) => !!node.closest?.("dialog, .miga-panel") });
  lenis = l;
  l.on("scroll", ScrollTrigger.update);
  const tick = (t: number) => l.raf(t * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  return () => {
    gsap.ticker.remove(tick);
    l.destroy();
    lenis = null;
  };
}

export const pauseScroll = (paused: boolean) => (paused ? lenis?.stop() : lenis?.start());

export function scrollToId(id: string) {
  const el = document.querySelector<HTMLElement>(id);
  if (!el) return;
  if (lenis) lenis.scrollTo(el);
  else el.scrollIntoView();
}

export { gsap, ScrollTrigger };
