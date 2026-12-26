/** AI receptionist: a web-standard Request -> Response handler. Runs on Vercel and in `vite dev`. */
import Anthropic from "@anthropic-ai/sdk";
import { ALL_FLAVORS, BOXES, CHRISTMAS_FLAVORS, PREMIUM_SURCHARGE, SHOP, availableExtras, type Lang } from "../src/data/menu.js";
import { boxable, earliestDate, validLine, type Details, type Line } from "../src/lib/order.js";

const MAX_TURNS = 24;
const MAX_CHARS = 600;
const MAX_BODY = 40_000;
const WINDOW_MS = 10 * 60_000;
const MAX_PER_WINDOW = 25;

// Best-effort only: per server instance. Put a platform rate limit in front for real traffic.
const hits = new Map<string, number[]>();
function limited(ip: string, now = Date.now()) {
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > MAX_PER_WINDOW;
}

function systemPrompt() {
  const menu = ALL_FLAVORS.map((f) => `- ${f.name} (id ${f.id}, ${f.category}, ${f.price} Bs): ${f.desc.es}`).join("\n");
  const extras = availableExtras().map((e) => `- ${e.name.es} (id ${e.id}, ${e.price} Bs): ${e.desc.es}`).join("\n");
  return `You are Miga, the AI receptionist on the website of IriCookies, a homemade cookie shop in ${SHOP.city} run by a small team. Your job is to help visitors choose cookies and turn that into an order they send to the team on WhatsApp.

Reply in the visitor's language (Spanish by default, Bolivian and friendly, using "tú"). Keep replies short, usually one to three sentences, in plain text without markdown, because they show in a small chat bubble.

MENU
${menu}

BOXES
${BOXES.map((b) => `- Box of ${b.size}: ${b.price} Bs`).join("\n")}
Each premium cookie in a box adds ${PREMIUM_SURCHARGE} Bs. Fit cookies are sold individually, not in boxes.

OTHER
${extras}
- Event cart rental (birthdays, celebrations, events): quoted by the team; needs date, place and event type.
- Cinnabon flavour has been announced as coming soon; it cannot be ordered yet.
${SHOP.showChristmas ? `- Christmas box flavours: ${CHRISTMAS_FLAVORS.join(", ")}. It is a December edition, so the team must confirm it is still available.` : ""}

HOW ORDERS WORK
Delivery or pickup in Santa Cruz, booked at least ${SHOP.leadDays} day ahead. WhatsApp: ${SHOP.phoneLabel}. The team confirms availability, delivery fee and payment on WhatsApp; you cannot confirm an order, take payment or promise a time.

The information above is all you know about the shop. For anything else (ingredients, allergens, address, delivery fee, payment methods, discounts, complaints), say a person on the team will answer on WhatsApp instead of guessing, since a wrong answer about allergens or price could hurt someone.

When the visitor has chosen what they want, call prepare_whatsapp_order so the page can show them the draft with a button to send it. Fill in only details they told you; use an empty string (or "unknown" for method) for the rest. A box must hold exactly as many cookies as its size, so if the flavours don't add up, ask. Write one short sentence before calling it. The page computes the total from the menu, so you don't need to.

Politely decline requests unrelated to IriCookies.`;
}

const obj = (properties: Record<string, unknown>) =>
  ({ type: "object" as const, properties, required: Object.keys(properties), additionalProperties: false });
const str = { type: "string" };

function orderTool() {
  const flavorIds = ALL_FLAVORS.filter((f) => boxable(f.id)).map((f) => f.id);
  const itemIds = [...ALL_FLAVORS.map((f) => f.id), ...availableExtras().map((e) => e.id)];
  return {
    name: "prepare_whatsapp_order",
    description: "Show the visitor an order draft with a button that opens WhatsApp. Call once they have chosen what they want, or again after they change it.",
    strict: true,
    eager_input_streaming: true,
    input_schema: obj({
      boxes: { type: "array", items: obj({ size: { type: "integer", enum: BOXES.map((b) => b.size) }, flavors: { type: "array", items: obj({ id: { type: "string", enum: flavorIds }, qty: { type: "integer" } }) } }) },
      items: { type: "array", description: "Individual cookies and other products", items: obj({ id: { type: "string", enum: itemIds }, qty: { type: "integer" } }) },
      customer_name: str,
      date: { type: "string", description: "YYYY-MM-DD, or empty" },
      method: { type: "string", enum: ["delivery", "pickup", "unknown"] },
      zone: str,
      note: str,
    }),
  };
}

/** Model output is checked like any other untrusted input. */
export function toDraft(input: any): { lines: Line[]; details: Partial<Details> } | null {
  if (!input || !Array.isArray(input.boxes) || !Array.isArray(input.items)) return null;
  const lines: unknown[] = input.boxes.map((b: any) => {
    const flavors: Record<string, number> = {};
    for (const f of Array.isArray(b?.flavors) ? b.flavors : []) flavors[f.id] = (flavors[f.id] ?? 0) + f.qty;
    return { kind: "box", size: b?.size, flavors };
  });
  const extraIds = new Set(availableExtras().map((e) => e.id));
  for (const i of input.items) lines.push({ kind: extraIds.has(i?.id) ? "extra" : "single", id: i?.id, qty: i?.qty });
  if (!lines.length || !lines.every(validLine)) return null;
  const text = (v: unknown) => (typeof v === "string" ? v.slice(0, 200) : "");
  const date = text(input.date);
  return {
    lines: lines as Line[],
    details: {
      name: text(input.customer_name),
      date: /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= earliestDate() ? date : "",
      method: input.method === "delivery" || input.method === "pickup" ? input.method : undefined,
      zone: text(input.zone),
      note: text(input.note),
    },
  };
}

function parseBody(raw: string): { lang: Lang; messages: Anthropic.Beta.BetaMessageParam[] } | null {
  try {
    const body = JSON.parse(raw);
    const list = body?.messages;
    if (!Array.isArray(list) || !list.length) return null;
    const messages = list.slice(-MAX_TURNS).map((m: any) => {
      if ((m?.role !== "user" && m?.role !== "assistant") || typeof m.content !== "string" || !m.content.trim()) throw new Error("bad");
      return { role: m.role, content: m.content.slice(0, MAX_CHARS) } as Anthropic.Beta.BetaMessageParam;
    });
    while (messages.length && messages[0].role !== "user") messages.shift();
    if (messages.at(-1)?.role !== "user") return null;
    return { lang: body.lang === "en" ? "en" : "es", messages };
  } catch {
    return null;
  }
}

const json = (status: number, error: string) => Response.json({ error }, { status });

export async function handleChat(req: Request): Promise<Response> {
  if (req.method !== "POST") return json(405, "method");
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (origin && host && new URL(origin).host !== host) return json(403, "origin");
  // 503 tells the page to switch to its offline receptionist.
  if (!process.env.ANTHROPIC_API_KEY) return json(503, "offline");
  if (limited(req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local")) return json(429, "rate");
  const raw = await req.text();
  const body = raw.length <= MAX_BODY ? parseBody(raw) : null;
  if (!body) return json(400, "bad_request");

  const client = new Anthropic();
  const model = process.env.ANTHROPIC_MODEL || "claude-opus-5-6";
  const fallback = /^claude-(opus-5|sonnet-5-[56]|fable-5)/.test(model);
  const encoder = new TextEncoder();
  const abort = new AbortController();

  const events = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: object) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
      try {
        const stream = client.beta.messages.stream({
          model,
          max_tokens: 4000,
          output_config: { effort: "low" },
          system: [
            { type: "text", text: systemPrompt(), cache_control: { type: "ephemeral" } },
            { type: "text", text: `Earliest bookable date: ${earliestDate()}. Website language: ${body.lang}.` },
          ],
          tools: [orderTool()],
          messages: body.messages,
          ...(fallback ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
        }, { signal: abort.signal });
        stream.on("text", (delta) => send({ type: "text", delta }));
        const message = await stream.finalMessage();

        if (message.stop_reason === "refusal") {
          send({ type: "handoff" });
        } else if (message.stop_reason === "tool_use") {
          // After a fallback, only calls made by the model that finished the turn count.
          const from = message.content.map((b) => b.type).lastIndexOf("fallback") + 1;
          const call = message.content.slice(from).find((b) => b.type === "tool_use");
          const draft = call && call.type === "tool_use" ? toDraft(call.input) : null;
          send(draft ? { type: "order", ...draft } : { type: "handoff" });
        }
        send({ type: "done" });
      } catch (err) {
        console.error("receptionist:", err instanceof Anthropic.APIError ? `${err.status} ${err.message}` : err);
        send({ type: "error" });
      }
      controller.close();
    },
    cancel() {
      abort.abort();
    },
  });

  return new Response(events, { headers: { "content-type": "text/event-stream", "cache-control": "no-store" } });
}
