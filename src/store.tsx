import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Lang } from "./data/menu.ts";
import { validLine, type Details, type Line } from "./lib/order.ts";
import { COPY, type Copy } from "./i18n.ts";

export const emptyDetails: Details = { name: "", date: "", method: "pickup", zone: "", note: "" };

function load<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
const save = (key: string, v: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* private mode: the order just lasts for this visit */
  }
};

function useShop() {
  const [lang, setLang] = useState<Lang>(() => load<Lang>("iri.lang", navigator.language.startsWith("en") ? "en" : "es"));
  const [lines, setLines] = useState<Line[]>(() => {
    const v = load<unknown>("iri.order", []);
    return Array.isArray(v) ? v.filter(validLine) : [];
  });
  const [details, setDetails] = useState<Details>(emptyDetails);
  const [drawer, setDrawer] = useState(false);
  const [chat, setChat] = useState(false);

  useEffect(() => {
    save("iri.lang", lang);
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => save("iri.order", lines), [lines]);

  /** Singles and extras merge into one line; every box is its own line. */
  const add = (line: Line) =>
    setLines((all) => {
      if (line.kind === "box") return [...all, line];
      const i = all.findIndex((l) => l.kind === line.kind && "id" in l && l.id === line.id);
      if (i < 0) return [...all, line];
      return all.map((l, n) => (n === i && l.kind !== "box" ? { ...l, qty: Math.min(100, l.qty + line.qty) } : l));
    });

  const t: Copy = COPY[lang];
  return { lang, setLang, t, lines, setLines, add, details, setDetails, drawer, setDrawer, chat, setChat };
}

const Ctx = createContext<ReturnType<typeof useShop> | null>(null);
export const ShopProvider = ({ children }: { children: ReactNode }) => <Ctx.Provider value={useShop()}>{children}</Ctx.Provider>;
export const useStore = () => useContext(Ctx)!;
