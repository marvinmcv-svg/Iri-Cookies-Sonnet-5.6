import { afterEach, describe, expect, it } from "vitest";
import { handleChat, toDraft } from "./receptionist.ts";

const base = { boxes: [], items: [], customer_name: "Ana", date: "2000-01-01", method: "unknown", zone: "", note: "" };
const post = (body: unknown, headers: Record<string, string> = {}) =>
  handleChat(new Request("http://shop.test/api/chat", { method: "POST", headers: { host: "shop.test", ...headers }, body: JSON.stringify(body) }));

afterEach(() => delete process.env.ANTHROPIC_API_KEY);

describe("order drafts from the model", () => {
  it("accepts a complete box and drops past dates", () => {
    const d = toDraft({ ...base, boxes: [{ size: 6, flavors: [{ id: "nido", qty: 4 }, { id: "biscoff", qty: 2 }] }], items: [{ id: "cookie-pie", qty: 1 }] });
    expect(d?.lines).toHaveLength(2);
    expect(d?.details.date).toBe("");
    expect(d?.details.method).toBeUndefined();
  });
  it("rejects short boxes and empty orders", () => {
    expect(toDraft({ ...base, boxes: [{ size: 6, flavors: [{ id: "nido", qty: 2 }] }] })).toBeNull();
    expect(toDraft(base)).toBeNull();
  });
});

describe("endpoint guards", () => {
  it("reports offline without a key", async () => {
    expect((await post({ messages: [{ role: "user", content: "hola" }] })).status).toBe(503);
  });
  it("blocks other origins and malformed bodies", async () => {
    process.env.ANTHROPIC_API_KEY = "test";
    expect((await post({}, { origin: "https://evil.test" })).status).toBe(403);
    expect((await post({ messages: [{ role: "system", content: "x" }] })).status).toBe(400);
  });
});
