import { useLayoutEffect, useRef } from "react";
import { ALL_FLAVORS, BOXES, flavorImage, type BoxSize } from "../data/menu.ts";
import { gsap, reducedMotion } from "../lib/motion.ts";
import { boxable, boxPrice } from "../lib/order.ts";
import { useStore } from "../store.tsx";
import { MinusIcon, PlusIcon } from "./ui.tsx";

export interface BoxState { size: BoxSize; slots: string[] }
const options = ALL_FLAVORS.filter((f) => boxable(f.id));

export const tally = (slots: string[]) => slots.reduce<Record<string, number>>((r, id) => ((r[id] = (r[id] ?? 0) + 1), r), {});

export function BoxBuilder({ box, setBox }: { box: BoxState; setBox: React.Dispatch<React.SetStateAction<BoxState>> }) {
  const { t, add, setDrawer } = useStore();
  const tray = useRef<HTMLDivElement>(null);
  const before = useRef(box.slots.length);
  const counts = tally(box.slots);
  const left = box.size - box.slots.length;
  const price = boxPrice(box.size, counts);

  // The newest cookie drops into its spot.
  useLayoutEffect(() => {
    const n = box.slots.length;
    if (n === before.current + 1 && !reducedMotion()) {
      const el = tray.current?.querySelectorAll(".slot img")[n - 1];
      if (el) gsap.fromTo(el, { y: -90, scale: 1.35, rotate: -60, opacity: 0 }, { y: 0, scale: 1, rotate: 0, opacity: 1, duration: 0.7, ease: "back.out(1.6)" });
    }
    before.current = n;
  }, [box.slots.length]);

  const put = (id: string) => setBox((b) => (b.slots.length < b.size ? { ...b, slots: [...b.slots, id] } : b));
  const take = (id: string) =>
    setBox((b) => {
      const i = b.slots.lastIndexOf(id);
      return i < 0 ? b : { ...b, slots: b.slots.filter((_, n) => n !== i) };
    });
  const surprise = () =>
    setBox((b) => ({ ...b, slots: [...b.slots, ...Array.from({ length: b.size - b.slots.length }, () => options[Math.floor(Math.random() * options.length)].id)] }));

  return (
    <section id="caja" className="section builder">
      <div className="head">
        <h2>{t.box.title} <span className="script">{t.box.script}</span></h2>
        <p>{t.box.sub}</p>
      </div>
      <div className="builder-grid">
        <div className="builder-box">
          <div className="segmented" role="group">
            {BOXES.map((b) => (
              <button key={b.size} aria-pressed={box.size === b.size} onClick={() => setBox((s) => ({ size: b.size, slots: s.slots.slice(0, b.size) }))}>
                {t.box.size(b.size)} · {b.price} Bs
              </button>
            ))}
          </div>
          <div ref={tray} className={`tray size-${box.size}`}>
            {Array.from({ length: box.size }, (_, i) => {
              const id = box.slots[i];
              const f = options.find((o) => o.id === id);
              return (
                <button key={i} className="slot" disabled={!f} onClick={() => take(id)} aria-label={f ? t.box.remove(f.name) : t.box.empty}>
                  {f && <img src={flavorImage(f.id) ?? "/brand/mark.svg"} className={flavorImage(f.id) ? "" : "mark"} alt="" />}
                </button>
              );
            })}
          </div>
          <div className="builder-actions">
            <button className="link" onClick={() => setBox((b) => ({ ...b, slots: [] }))} disabled={!box.slots.length}>{t.box.clear}</button>
            <button className="link" onClick={surprise} disabled={!left}>{t.box.surprise}</button>
          </div>
          <button
            className="btn wide"
            disabled={left > 0}
            onClick={() => {
              add({ kind: "box", size: box.size, flavors: counts });
              setBox((b) => ({ ...b, slots: [] }));
              setDrawer(true);
            }}
          >
            {left > 0 ? t.box.left(left) : t.box.add(price)}
          </button>
        </div>
        <ul className="picker">
          {options.map((f) => (
            <li key={f.id}>
              <img src={flavorImage(f.id) ?? "/brand/mark.svg"} alt="" width="56" height="56" loading="lazy" />
              <div>
                <strong>{f.name}</strong>
                <span>{f.category === "premium" ? "Premium · +5 Bs" : t.flavors.tabs.classic}</span>
              </div>
              <div className="stepper">
                <button onClick={() => take(f.id)} disabled={!counts[f.id]} aria-label={t.box.remove(f.name)}><MinusIcon /></button>
                <output>{counts[f.id] ?? 0}</output>
                <button onClick={() => put(f.id)} disabled={!left} aria-label={t.box.more(f.name)}><PlusIcon /></button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
