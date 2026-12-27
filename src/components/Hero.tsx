import { useEffect, useRef, useState } from "react";
import { FLAVORS, flavorImage } from "../data/menu.ts";
import { gsap, reducedMotion, scrollToId } from "../lib/motion.ts";
import { useStore } from "../store.tsx";
import type { BoxState } from "./BoxBuilder.tsx";
import { PauseIcon, PlayIcon } from "./ui.tsx";

/** Wheel order (neighbours contrast) with each flavor's screen colour and text colour. */
const LOOK = [
  ["biscoff", "#a4551a", "#fff6ea"],
  ["red-velvet", "#7c1f30", "#fff1f2"],
  ["cookies-cream", "#efc7d1", "#3d150a"],
  ["nutella", "#3f1a0d", "#ffeeda"],
  ["smores", "#f3dfbf", "#3d150a"],
  ["salted-caramel", "#8a4a0e", "#fff6ea"],
  ["nido", "#fbf0dc", "#4a1c0e"],
  ["double-chocolate", "#5a2a1c", "#ffeeda"],
  ["chocolate-chip", "#f4c9d2", "#3d150a"],
] as const;
const WHEEL = LOOK.map(([id, bg, ink]) => ({ ...FLAVORS.find((f) => f.id === id)!, bg, ink }));
const N = WHEEL.length;
const HALF = Math.floor(N / 2);
const mod = (n: number) => ((n % N) + N) % N;

export function Hero({ box, onPick }: { box: BoxState; onPick: (id: string) => void }) {
  const { t, lang } = useStore();
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const crumbs = useRef<{ burst: () => void; dispose: () => void } | null>(null);
  const swipe = useRef<number | null>(null);
  // `turn` counts every step taken, so the cookies keep spinning the same way.
  const [turn, setTurn] = useState(0);
  const [playing, setPlaying] = useState(() => !reducedMotion());
  const i = mod(turn);
  const flavor = WHEEL[i];
  const full = box.slots.length >= box.size;

  const go = (step: number) => {
    setPlaying(false);
    setTurn((n) => n + step);
  };

  useEffect(() => {
    if (!playing) return;
    let visible = true;
    const seen = new IntersectionObserver(([e]) => (visible = e.intersectionRatio > 0.5), { threshold: [0, 0.5, 1] });
    seen.observe(root.current!);
    const id = setInterval(() => visible && !document.hidden && setTurn((n) => n + 1), 4200);
    return () => {
      clearInterval(id);
      seen.disconnect();
    };
  }, [playing]);

  // The transparent nav takes the flavor's colours while it sits on the hero.
  useEffect(() => {
    const html = document.documentElement;
    html.style.setProperty("--wheel-bg", flavor.bg);
    html.style.setProperty("--wheel-ink", flavor.ink);
    html.dataset.wheel = flavor.ink.startsWith("#ff") ? "dark" : "light";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", flavor.bg);
  }, [flavor]);

  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false;
    else crumbs.current?.burst();
  }, [turn]);

  useEffect(() => {
    if (reducedMotion()) return;
    let dead = false;
    import("../three/crumbs.ts")
      .then((m) => {
        if (!dead) crumbs.current = m.createCrumbs(canvas.current!);
      })
      .catch(() => {}); // no WebGL: the wheel works without crumbs
    const ctx = gsap.context(() => {
      gsap.from(".wheel-in", { yPercent: 70, scale: 0.5, rotate: -140, opacity: 0, duration: 1.4, ease: "expo.out", stagger: { each: 0.07, from: "center" } });
      gsap.to(stage.current, { yPercent: 14, rotate: 8, ease: "none", scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true } });
    }, root);
    return () => {
      dead = true;
      ctx.revert();
      crumbs.current?.dispose();
      crumbs.current = null;
    };
  }, []);

  return (
    <section
      ref={root}
      id="top"
      className="wheel"
      aria-roledescription="carousel"
      aria-label={t.hero.wheel}
      onPointerDown={(e) => (swipe.current = e.clientX)}
      onPointerCancel={() => (swipe.current = null)}
      onPointerUp={(e) => {
        const dx = swipe.current === null ? 0 : e.clientX - swipe.current;
        swipe.current = null;
        if (Math.abs(dx) > 45) go(dx < 0 ? 1 : -1);
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(-1);
        if (e.key === "ArrowRight") go(1);
      }}
    >
      <h1 className="sr-only">{t.hero.title}</h1>
      <p className="wheel-name" key={flavor.id} aria-live={playing ? "off" : "polite"}>{flavor.name}</p>

      <div ref={stage} className="wheel-stage">
        <canvas ref={canvas} aria-hidden="true" />
        {WHEEL.map((f, k) => {
          const d = mod(k - i + HALF) - HALF;
          const angle = d * 38;
          return (
            <div
              key={f.id}
              className="wheel-cookie"
              style={{
                transform: `rotate(${angle}deg) translateY(calc(-1 * var(--r))) rotate(${-angle}deg) scale(${d === 0 ? 1 : 0.42})`,
                opacity: Math.abs(d) > 1 ? 0 : 1,
                zIndex: 10 - Math.abs(d),
                pointerEvents: Math.abs(d) === 1 ? "auto" : "none",
              }}
              onClick={() => d !== 0 && go(d)}
            >
              <div className="wheel-in">
                <img src={flavorImage(f.id)!} alt={d === 0 ? f.name : ""} draggable={false} style={{ transform: `rotate(${(turn + k) * 51}deg)` }} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="wheel-info">
        <p>{flavor.desc[lang]}</p>
        <p className="wheel-price">{flavor.price} Bs</p>
      </div>

      <div className="wheel-actions">
        <button className="btn wheel-add" onClick={() => (full ? scrollToId("#caja") : (setPlaying(false), onPick(flavor.id)))}>
          {full ? t.hero.full : t.hero.add}
        </button>
        <div className="wheel-arrows">
          <button onClick={() => go(-1)} aria-label={t.hero.prev}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          </button>
          <button onClick={() => setPlaying((p) => !p)} aria-label={playing ? t.hero.pause : t.hero.play}>
            {playing ? <PauseIcon /> : <PlayIcon />}
          </button>
          <button onClick={() => go(1)} aria-label={t.hero.next}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>
        <button className="link" onClick={() => scrollToId("#caja")}>{t.hero.box(box.slots.length, box.size)}</button>
      </div>
    </section>
  );
}
