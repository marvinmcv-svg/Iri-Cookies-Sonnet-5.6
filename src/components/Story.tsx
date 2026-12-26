/** Everything after the box builder: extras, December box, kitchen, event cart, how-to and footer. */
import { useEffect, useRef, useState, type FormEvent } from "react";
import { CHRISTMAS_FLAVORS, SHOP, availableExtras } from "../data/menu.ts";
import { gsap, reducedMotion } from "../lib/motion.ts";
import { earliestDate, whatsappUrl } from "../lib/order.ts";
import { useStore } from "../store.tsx";
import { BiteEdge, PauseIcon, PlayIcon, Wordmark } from "./ui.tsx";

export function More() {
  const { t, lang, add, setDrawer } = useStore();
  const photos: Record<string, string> = { "bake-your-own": "/photos/bake-your-own.webp", "cookie-pie": "/photos/cookie-pie.webp" };
  return (
    <section id="mas" className="section more">
      <div className="head"><h2>{t.more.title}</h2></div>
      <div className="mosaic">
        {availableExtras().filter((e) => photos[e.id]).map((e) => (
          <article key={e.id} className={`treat ${e.id}`}>
            <figure><img data-parallax src={photos[e.id]} alt={e.name[lang]} loading="lazy" /></figure>
            <h3>{e.name[lang]}</h3>
            <p>{e.desc[lang]}</p>
            <div className="treat-buy">
              <span className="price">{e.price} Bs</span>
              <button className="btn small" onClick={() => { add({ kind: "extra", id: e.id, qty: 1 }); setDrawer(true); }}>{t.more.add}</button>
            </div>
          </article>
        ))}
        <article className="treat gift">
          <figure><img data-parallax src="/photos/gift-boxes.webp" alt={t.more.gift} loading="lazy" /></figure>
          <h3>{t.more.gift}</h3>
          <p>{t.more.giftSub}</p>
        </article>
      </div>
    </section>
  );
}

/** Loops only while on screen, never autoplays for reduced motion, and can be paused. */
function Clip({ name, label }: { name: string; label: string }) {
  const { t } = useStore();
  const video = useRef<HTMLVideoElement>(null);
  const [wanted, setWanted] = useState(() => !reducedMotion());
  useEffect(() => {
    const v = video.current!;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && wanted) v.play().catch(() => setWanted(false));
      else v.pause();
    }, { threshold: 0.25 });
    io.observe(v);
    return () => io.disconnect();
  }, [wanted]);
  return (
    <div className="clip">
      <video ref={video} src={`/video/${name}.mp4`} poster={`/video/${name}.jpg`} muted loop playsInline preload="none" aria-label={label} />
      <button onClick={() => setWanted((w) => !w)} aria-label={wanted ? t.kitchen.pause : t.kitchen.play}>{wanted ? <PauseIcon /> : <PlayIcon />}</button>
    </div>
  );
}

export function Christmas() {
  const { t, add, setDrawer } = useStore();
  if (!SHOP.showChristmas) return null;
  return (
    <section className="xmas">
      <BiteEdge color="var(--berry)" />
      <div className="xmas-inner">
        <div>
          <h2>{t.xmas.title} <span className="script">{t.xmas.script}</span></h2>
          <p>{t.xmas.sub}</p>
          <h3>{t.xmas.inside}</h3>
          <ul className="xmas-flavors">{CHRISTMAS_FLAVORS.map((f) => <li key={f}>{f}</li>)}</ul>
          <button className="btn light" onClick={() => { add({ kind: "extra", id: "christmas-box", qty: 1 }); setDrawer(true); }}>{t.xmas.cta}</button>
          <p className="fine">{t.xmas.note}</p>
        </div>
        <div className="xmas-media">
          <Clip name="christmas" label="Christmas Cookie Box" />
          <img src="/photos/christmas-flavors.webp" alt={CHRISTMAS_FLAVORS.join(", ")} loading="lazy" />
        </div>
      </div>
    </section>
  );
}

export function Kitchen() {
  const { t } = useStore();
  return (
    <section className="section kitchen">
      <div className="head">
        <h2>{t.kitchen.title} <span className="script">{t.kitchen.script}</span></h2>
        <p>{t.kitchen.sub}</p>
      </div>
      <div className="kitchen-grid">
        <Clip name="kitchen" label={t.kitchen.title} />
        <figure><img data-parallax src="/photos/oven.webp" alt="" loading="lazy" /></figure>
        <figure><img data-parallax src="/photos/box-open.webp" alt="" loading="lazy" /></figure>
      </div>
    </section>
  );
}

export function EventCart() {
  const { t } = useStore();
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const date = String(f.get("date")).split("-").reverse().join("/");
    window.open(whatsappUrl(t.events.msg(date, String(f.get("place")), String(f.get("type")))), "_blank", "noopener");
  };
  return (
    <section id="carrito" className="section events">
      <figure className="cart-photo"><img src="/photos/cart.webp" alt={t.events.alt} loading="lazy" /></figure>
      <div>
        <h2>{t.events.title}</h2>
        <p>{t.events.sub}</p>
        <form onSubmit={submit} className="fields">
          <label>{t.events.date}<input type="date" name="date" min={earliestDate()} required /></label>
          <label>{t.events.place}<input name="place" required maxLength={120} /></label>
          <label className="full">{t.events.type}<input name="type" required maxLength={120} placeholder={t.events.typePh} /></label>
          <button className="btn full">{t.events.cta}</button>
        </form>
      </div>
    </section>
  );
}

export function HowTo() {
  const { t } = useStore();
  return (
    <section className="section how">
      <div className="head"><h2>{t.how.title}</h2></div>
      <ol className="steps">
        {t.how.steps.map(([h, p]) => <li key={h}><h3>{h}</h3><p>{p}</p></li>)}
      </ol>
      <div className="faq">
        {t.how.faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
      </div>
    </section>
  );
}

export function Footer() {
  const { t, lang } = useStore();
  return (
    <footer className="footer">
      <BiteEdge color="var(--cocoa)" />
      <div className="footer-inner">
        <img className="footer-mark" src="/brand/mark.svg" alt="" loading="lazy" />
        <h2>{t.footer.title}</h2>
        <a className="btn light" href={whatsappUrl(lang === "es" ? "¡Hola IriCookies!" : "Hi IriCookies!")} target="_blank" rel="noopener">{t.footer.cta}</a>
        <p>{SHOP.city} · {SHOP.phoneLabel}</p>
        <p>
          <a href={SHOP.instagram} target="_blank" rel="noopener">@iri_cookies</a>
          {" · "}
          <a href={SHOP.menuUrl} target="_blank" rel="noopener">{t.footer.menu}</a>
        </p>
        <div className="footer-word"><Wordmark height={40} /></div>
      </div>
    </footer>
  );
}

export function useParallax(dep: unknown) {
  useEffect(() => {
    if (reducedMotion()) return;
    const ctx = gsap.context(() => {
      document.querySelectorAll<HTMLElement>("[data-parallax]").forEach((el) =>
        gsap.fromTo(el, { yPercent: -7, scale: 1.16 }, { yPercent: 7, scale: 1.16, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } }),
      );
    });
    return () => ctx.revert();
  }, [dep]);
}
