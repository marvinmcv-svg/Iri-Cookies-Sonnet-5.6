/** The WhatsApp funnel: review the order, add details, send a ready-written message. */
import { useEffect, useRef, useState, type FormEvent } from "react";
import { SHOP } from "../data/menu.ts";
import { pauseScroll, scrollToId } from "../lib/motion.ts";
import { earliestDate, lineLabel, linePrice, orderMessage, total, whatsappUrl } from "../lib/order.ts";
import { useStore } from "../store.tsx";
import { CloseIcon, MinusIcon, PlusIcon } from "./ui.tsx";

export function OrderDrawer() {
  const { t, lang, lines, setLines, details, setDetails, drawer, setDrawer } = useStore();
  const ref = useRef<HTMLDialogElement>(null);
  const [sent, setSent] = useState("");

  useEffect(() => {
    const d = ref.current!;
    if (drawer && !d.open) d.showModal();
    if (!drawer && d.open) d.close();
    pauseScroll(drawer);
    if (!drawer) setSent("");
  }, [drawer]);

  const set = (k: keyof typeof details, v: string) => {
    setDetails((d) => ({ ...d, [k]: v }));
    setSent("");
  };
  const step = (i: number, by: number) => {
    setSent("");
    setLines((all) =>
      all.flatMap((l, n) => (n !== i || l.kind === "box" ? [l] : l.qty + by > 0 ? [{ ...l, qty: Math.min(100, l.qty + by) }] : [])),
    );
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const url = whatsappUrl(orderMessage(lines, details, lang));
    window.open(url, "_blank", "noopener");
    setSent(url);
  };

  return (
    <dialog ref={ref} className="drawer" aria-labelledby="drawer-title" onClose={() => setDrawer(false)} onClick={(e) => e.target === ref.current && setDrawer(false)}>
      <div className="drawer-panel">
        <header>
          <h2 id="drawer-title">{t.drawer.title}</h2>
          <button className="icon-btn" onClick={() => setDrawer(false)} aria-label={t.drawer.close}><CloseIcon /></button>
        </header>
        {!lines.length ? (
          <div className="drawer-empty">
            <img src="/brand/mark.svg" alt="" />
            <p>{t.drawer.empty}</p>
            <button className="btn" onClick={() => { setDrawer(false); setTimeout(() => scrollToId("#caja"), 50); }}>{t.drawer.start}</button>
          </div>
        ) : (
          <div className="drawer-body">
            <ul className="lines">
              {lines.map((l, i) => (
                <li key={i}>
                  <span>{lineLabel(l, lang)}</span>
                  <b>{linePrice(l)} Bs</b>
                  {l.kind === "box" ? (
                    <button className="link" onClick={() => setLines((all) => all.filter((_, n) => n !== i))}>{t.drawer.remove}</button>
                  ) : (
                    <div className="stepper">
                      <button onClick={() => step(i, -1)} aria-label={t.drawer.less}><MinusIcon /></button>
                      <output>{l.qty}</output>
                      <button onClick={() => step(i, 1)} aria-label={t.drawer.more}><PlusIcon /></button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
            <p className="total"><span>{t.drawer.total}</span><b>{total(lines)} Bs</b></p>
            <p className="fine">{t.drawer.delivery}</p>
            <form className="fields" onSubmit={submit}>
              <label>{t.drawer.name}<input value={details.name} onChange={(e) => set("name", e.target.value)} required autoComplete="name" maxLength={80} /></label>
              <label>{t.drawer.date}<input type="date" value={details.date} min={earliestDate()} onChange={(e) => set("date", e.target.value)} required /></label>
              <fieldset className="full">
                <legend>{t.drawer.method}</legend>
                <div className="segmented">
                  {(["pickup", "delivery"] as const).map((m) => (
                    <button type="button" key={m} aria-pressed={details.method === m} onClick={() => set("method", m)}>{m === "pickup" ? t.drawer.pickup : t.drawer.ship}</button>
                  ))}
                </div>
              </fieldset>
              {details.method === "delivery" && (
                <label className="full">{t.drawer.zone}<input value={details.zone} onChange={(e) => set("zone", e.target.value)} required maxLength={160} autoComplete="street-address" /></label>
              )}
              <label className="full">{t.drawer.note}<textarea value={details.note} onChange={(e) => set("note", e.target.value)} rows={2} maxLength={300} /></label>
              <details className="full"><summary>{t.drawer.preview}</summary><pre>{orderMessage(lines, details, lang)}</pre></details>
              <button className="btn full whatsapp">{t.drawer.send} · {SHOP.phoneLabel}</button>
            </form>
            {sent && (
              <div className="sent" role="status">
                <p>{t.drawer.sent}</p>
                <a href={sent} target="_blank" rel="noopener">{t.drawer.again}</a>
                <button className="link" onClick={() => { setLines([]); setSent(""); }}>{t.drawer.reset}</button>
              </div>
            )}
          </div>
        )}
      </div>
    </dialog>
  );
}
