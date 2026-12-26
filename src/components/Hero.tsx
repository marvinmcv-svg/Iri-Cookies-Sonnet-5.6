import { useEffect, useRef, useState } from "react";
import { gsap, reducedMotion, ScrollTrigger, scrollToId } from "../lib/motion.ts";
import { useStore } from "../store.tsx";

export function Hero() {
  const { t, setChat } = useStore();
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [still, setStill] = useState(reducedMotion);
  const [ready, setReady] = useState(false);
  const [beat, setBeat] = useState(0);

  useEffect(() => {
    if (still) return;
    let dead = false;
    let cookie: Awaited<ReturnType<typeof import("../three/cookie.ts").createCookie>> | undefined;
    let progress = 0;
    const trigger = ScrollTrigger.create({
      trigger: root.current,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (s) => {
        progress = s.progress;
        cookie?.setProgress(progress);
        setBeat(progress < 0.33 ? 0 : progress < 0.62 ? 1 : 2);
      },
    });
    const move = (e: PointerEvent) => cookie?.point(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5);
    window.addEventListener("pointermove", move);
    import("../three/cookie.ts")
      .then((m) => m.createCookie(canvas.current!, "/cookies/hero-texture.webp"))
      .then((c) => {
        if (dead) return c.dispose();
        cookie = c;
        c.setProgress(progress);
        setReady(true);
      })
      .catch(() => setStill(true)); // no WebGL: show the photograph
    const intro = gsap.from(root.current!.querySelectorAll(".hero-line > span"), { yPercent: 108, duration: 1.3, ease: "expo.out", stagger: 0.09, delay: 0.1 });
    return () => {
      dead = true;
      trigger.kill();
      intro.revert();
      window.removeEventListener("pointermove", move);
      cookie?.dispose();
    };
  }, [still, t]);

  const words = t.hero.title.split(", ");
  return (
    <section ref={root} id="top" className={still ? "hero still" : "hero"}>
      <div className="hero-stage">
        <div className="hero-copy">
          <h1 key={t.hero.title}>
            {words.map((w, i) => <span className="hero-line" key={w}><span>{w}{i < words.length - 1 ? "," : ""}</span></span>)}
          </h1>
          <p className="tagline script">good fillings</p>
          <p>{t.hero.sub}</p>
          <div className="actions">
            <button className="btn" onClick={() => scrollToId("#caja")}>{t.hero.cta}</button>
            <button className="btn ghost" onClick={() => setChat(true)}>{t.hero.chat}</button>
          </div>
        </div>
        <div className="hero-art">
          {still ? (
            <img src="/cookies/hero.webp" alt={t.hero.alt} />
          ) : (
            <>
              <img src="/cookies/hero.webp" alt="" className={ready ? "poster gone" : "poster"} />
              <canvas ref={canvas} role="img" aria-label={t.hero.alt} />
              <p className="hero-beat script" key={beat} aria-hidden="true">{t.hero.beats[beat]}</p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
