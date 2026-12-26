import { useEffect, useRef, useState } from "react";
import { ALL_FLAVORS, flavorImage, type Category, type Flavor } from "../data/menu.ts";
import { gsap, reducedMotion, ScrollTrigger, scrollToId } from "../lib/motion.ts";
import { boxable } from "../lib/order.ts";
import { useStore } from "../store.tsx";

export function Plate({ flavor, className = "" }: { flavor: Flavor; className?: string }) {
  const src = flavorImage(flavor.id);
  return src ? (
    <img className={`cookie ${className}`} src={src} alt={flavor.name} width="520" height="520" loading="lazy" />
  ) : (
    <img className={`cookie mark ${className}`} src="/brand/mark.svg" alt="" loading="lazy" />
  );
}

export function Flavors({ onPick }: { onPick: (id: string) => void }) {
  const { t, lang, add } = useStore();
  const [tab, setTab] = useState<Category>("classic");
  const [added, setAdded] = useState("");
  const list = useRef<HTMLUListElement>(null);
  const flavors = ALL_FLAVORS.filter((f) => f.category === tab);

  useEffect(() => {
    if (reducedMotion()) return;
    const ctx = gsap.context(() => {
      list.current!.querySelectorAll<HTMLElement>(".flavor").forEach((row, i) => {
        gsap.fromTo(row.querySelector(".cookie"), { rotate: i % 2 ? 40 : -40 }, {
          rotate: i % 2 ? -18 : 18,
          ease: "none",
          scrollTrigger: { trigger: row, start: "top bottom", end: "bottom top", scrub: 0.6 },
        });
      });
    }, list);
    ScrollTrigger.refresh();
    return () => ctx.revert();
  }, [tab]);

  return (
    <section id="sabores" className="section flavors">
      <div className="head">
        <h2>{t.flavors.title}</h2>
        <p>{t.flavors.sub}</p>
      </div>
      <div className="segmented" role="group" aria-label={t.nav.flavors}>
        {(["classic", "premium", "fit"] as const).map((c) => (
          <button key={c} aria-pressed={tab === c} onClick={() => setTab(c)}>{t.flavors.tabs[c]}</button>
        ))}
      </div>
      <ul ref={list} className="flavor-list">
        {flavors.map((f) => (
          <li key={f.id} className="flavor" style={{ "--tint": f.tint } as React.CSSProperties}>
            <div className="plate"><Plate flavor={f} /></div>
            <div className="flavor-info">
              <h3>{f.name}</h3>
              <p>{f.desc[lang]}</p>
              <p className="price">{f.price} Bs</p>
              <div className="actions">
                <button className="btn small" onClick={() => { add({ kind: "single", id: f.id, qty: 1 }); setAdded(f.id); }}>
                  {added === f.id ? t.flavors.added : t.flavors.add}
                </button>
                {boxable(f.id) && (
                  <button className="btn small ghost" onClick={() => { onPick(f.id); scrollToId("#caja"); }}>{t.flavors.toBox}</button>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
      {tab === "classic" && <p className="soon">{t.flavors.soon}</p>}
      <p className="sr-only" aria-live="polite">{added && `${t.flavors.added}: ${ALL_FLAVORS.find((f) => f.id === added)?.name}`}</p>
    </section>
  );
}
