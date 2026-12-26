import { ALL_FLAVORS, BOXES, PREMIUM_SURCHARGE, SHOP, availableExtras, type BoxSize, type Lang } from "../data/menu.js";

export type Line =
  | { kind: "box"; size: BoxSize; flavors: Record<string, number> }
  | { kind: "single"; id: string; qty: number }
  | { kind: "extra"; id: string; qty: number };

export interface Details {
  name: string;
  date: string; // yyyy-mm-dd
  method: "delivery" | "pickup";
  zone: string;
  note: string;
}

const flavor = (id: string) => ALL_FLAVORS.find((f) => f.id === id);
const extra = (id: string) => availableExtras().find((e) => e.id === id);
const count = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);

/** Fit cookies are priced individually on the menu, so they do not go in packs. */
export const boxable = (id: string) => {
  const f = flavor(id);
  return !!f && f.category !== "fit";
};

export const boxPrice = (size: BoxSize, flavors: Record<string, number>): number => {
  const base = BOXES.find((b) => b.size === size)!.price;
  const premium = Object.entries(flavors).reduce((n, [id, q]) => n + (flavor(id)?.category === "premium" ? q : 0), 0);
  return base + premium * PREMIUM_SURCHARGE;
};

export const linePrice = (l: Line): number => {
  if (l.kind === "box") return boxPrice(l.size, l.flavors);
  return (l.kind === "single" ? flavor(l.id)?.price : extra(l.id)?.price)! * l.qty;
};

export const total = (lines: Line[]) => lines.reduce((n, l) => n + linePrice(l), 0);

/** Drops anything that is not a real, complete line (stale storage, model output). */
export function validLine(x: unknown): x is Line {
  if (!x || typeof x !== "object") return false;
  const l = x as Record<string, any>;
  const qty = (n: unknown) => Number.isInteger(n) && (n as number) > 0 && (n as number) <= 100;
  if (l.kind === "box") {
    if (!BOXES.some((b) => b.size === l.size) || !l.flavors || typeof l.flavors !== "object") return false;
    const e = Object.entries(l.flavors as Record<string, unknown>);
    return e.every(([id, n]) => boxable(id) && qty(n)) && count(l.flavors) === l.size;
  }
  if (l.kind === "single") return !!flavor(l.id) && qty(l.qty);
  if (l.kind === "extra") return !!extra(l.id) && qty(l.qty);
  return false;
}

export const lineLabel = (l: Line, lang: Lang): string => {
  if (l.kind === "box") {
    const inside = Object.entries(l.flavors).map(([id, n]) => `${n}× ${flavor(id)!.name}`).join(", ");
    return `${lang === "es" ? "Caja de" : "Box of"} ${l.size} (${inside})`;
  }
  const name = l.kind === "single" ? flavor(l.id)!.name : extra(l.id)!.name[lang];
  return `${l.qty}× ${name}`;
};

/** Today in Santa Cruz plus the lead time, as yyyy-mm-dd. */
export function earliestDate(now = new Date()): string {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: SHOP.timeZone }).format(now);
  const d = new Date(`${today}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + SHOP.leadDays);
  return d.toISOString().slice(0, 10);
}

export const whatsappUrl = (text: string) => `https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(text)}`;

export function orderMessage(lines: Line[], d: Partial<Details>, lang: Lang): string {
  const es = lang === "es";
  const out = [es ? "¡Hola IriCookies! Quiero hacer un pedido:" : "Hi IriCookies! I’d like to order:", ""];
  for (const l of lines) out.push(`• ${lineLabel(l, lang)}: ${linePrice(l)} Bs`);
  out.push("", `${es ? "Total estimado" : "Estimated total"}: ${total(lines)} Bs`);
  if (d.name) out.push(`${es ? "Nombre" : "Name"}: ${d.name}`);
  if (d.date) out.push(`${es ? "Fecha" : "Date"}: ${d.date.split("-").reverse().join("/")}`);
  if (d.method === "delivery") out.push(`Delivery${d.zone ? `: ${d.zone}` : ""}`);
  if (d.method === "pickup") out.push(es ? "Recojo (pickup)" : "Pickup");
  if (d.note) out.push(`${es ? "Nota" : "Note"}: ${d.note}`);
  return out.join("\n");
}
