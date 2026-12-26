import { describe, expect, it } from "vitest";
import { answer } from "./brain.ts";
import { boxPrice, earliestDate, orderMessage, total, validLine, whatsappUrl, type Line } from "./order.ts";

describe("pricing matches the menu", () => {
  it("prices boxes", () => {
    expect(boxPrice(6, { "chocolate-chip": 6 })).toBe(87);
    expect(boxPrice(12, { nido: 12 })).toBe(168);
  });
  it("adds 5 Bs per premium cookie", () => {
    expect(boxPrice(6, { biscoff: 2, nutella: 1, nido: 3 })).toBe(102);
  });
  it("totals singles and extras", () => {
    const lines: Line[] = [{ kind: "single", id: "fit-double", qty: 2 }, { kind: "extra", id: "cookie-pie", qty: 1 }];
    expect(total(lines)).toBe(109);
  });
});

describe("validLine", () => {
  it("rejects incomplete boxes, fit cookies in packs and unknown ids", () => {
    expect(validLine({ kind: "box", size: 6, flavors: { nido: 5 } })).toBe(false);
    expect(validLine({ kind: "box", size: 6, flavors: { "fit-chip": 6 } })).toBe(false);
    expect(validLine({ kind: "single", id: "nope", qty: 1 })).toBe(false);
    expect(validLine({ kind: "extra", id: "cookie-pie", qty: -1 })).toBe(false);
    expect(validLine({ kind: "box", size: 6, flavors: { nido: 6 } })).toBe(true);
  });
});

describe("WhatsApp hand-off", () => {
  it("uses the Santa Cruz date, not UTC", () => {
    // 02:00 UTC on the 27th is still the 26th in Santa Cruz (UTC-4).
    expect(earliestDate(new Date("2026-12-27T02:00:00Z"))).toBe("2026-12-27");
  });
  it("builds a readable prefilled message", () => {
    const msg = orderMessage([{ kind: "box", size: 6, flavors: { nido: 6 } }], { name: "Ana", method: "pickup", date: "2027-01-05" }, "es");
    expect(msg).toContain("Caja de 6 (6× Nido): 87 Bs");
    expect(msg).toContain("05/01/2027");
    expect(decodeURIComponent(whatsappUrl(msg))).toContain("wa.me/59169078820?text=¡Hola");
  });
});

describe("offline receptionist", () => {
  it("answers price questions in both languages", () => {
    expect(answer("¿Cuánto cuesta la caja?", "es").text).toContain("87");
    expect(answer("how much is a box", "en").text).toContain("168");
  });
  it("sends allergy questions to a human", () => {
    expect(answer("tienen gluten?", "es").handoff).toBeTruthy();
  });
});
