import { useEffect, useState } from "react";
import { scrollToId } from "../lib/motion.ts";
import { useStore } from "../store.tsx";
import { BagIcon, BoxIcon, ChatIcon, CookieIcon, Wordmark } from "./ui.tsx";

export const count = (lines: ReturnType<typeof useStore>["lines"]) => lines.reduce((n, l) => n + (l.kind === "box" ? 1 : l.qty), 0);

export function Nav() {
  const { t, lang, setLang, lines, setDrawer } = useStore();
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    const on = () => setSolid(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const links = [["#sabores", t.nav.flavors], ["#caja", t.nav.box], ["#mas", t.nav.more], ["#carrito", t.nav.events]];
  return (
    <header className={solid ? "nav solid" : "nav"}>
      <a href="#top" className="nav-brand"><Wordmark height={24} /></a>
      <nav aria-label="Principal">{links.map(([h, l]) => <a key={h} href={h}>{l}</a>)}</nav>
      <div className="nav-end">
        <button className="lang" onClick={() => setLang(lang === "es" ? "en" : "es")} aria-label={lang === "es" ? "Switch to English" : "Cambiar a español"}>
          {lang === "es" ? "EN" : "ES"}
        </button>
        <button className="btn small nav-order" onClick={() => setDrawer(true)}>
          <BagIcon /> {t.nav.order} {count(lines) > 0 && <span className="badge">{count(lines)}</span>}
        </button>
      </div>
    </header>
  );
}

/** Thumb-reach actions on phones, in the spirit of an ordering app. */
export function BottomBar() {
  const { t, lines, setDrawer, setChat } = useStore();
  return (
    <div className="bottom-bar">
      <button onClick={() => scrollToId("#sabores")}><CookieIcon />{t.bar.flavors}</button>
      <button onClick={() => scrollToId("#caja")}><BoxIcon />{t.bar.box}</button>
      <button onClick={() => setChat(true)}><ChatIcon />{t.bar.miga}</button>
      <button className="primary" onClick={() => setDrawer(true)}>
        <BagIcon />{t.bar.order}{count(lines) > 0 && <span className="badge">{count(lines)}</span>}
      </button>
    </div>
  );
}
