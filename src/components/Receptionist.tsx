/** "Miga", the receptionist chat. Streams from /api/chat; falls back to offline answers. */
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Lang } from "../data/menu.ts";
import { answer, type Reply } from "../lib/brain.ts";
import { pauseScroll, scrollToId } from "../lib/motion.ts";
import { lineLabel, total, whatsappUrl, type Details, type Line } from "../lib/order.ts";
import { emptyDetails, useStore } from "../store.tsx";
import { ChatIcon, CloseIcon, SendIcon } from "./ui.tsx";

interface Message {
  role: "user" | "assistant";
  text: string;
  order?: { lines: Line[]; details: Partial<Details> };
  handoff?: string;
  goto?: Reply["goto"];
}

type Event_ =
  | { type: "text"; delta: string }
  | { type: "order"; lines: Line[]; details: Partial<Details> }
  | { type: "handoff" | "done" | "error" };

async function ask(history: Message[], lang: Lang, onEvent: (e: Event_) => void, signal: AbortSignal) {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ lang, messages: history.filter((m) => m.text).map((m) => ({ role: m.role, content: m.text })) }),
    signal,
  });
  if (res.status === 429) return "rate" as const;
  // No key, or a static host without the function.
  if (!res.ok || !res.headers.get("content-type")?.includes("text/event-stream")) return "offline" as const;
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finished = false;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split("\n\n");
    buffer = parts.pop()!;
    for (const p of parts) {
      const event = JSON.parse(p.slice(6)) as Event_;
      finished ||= event.type === "done" || event.type === "error";
      onEvent(event);
    }
  }
  return finished ? ("ok" as const) : ("broken" as const);
}

export function Receptionist() {
  const { t, lang, chat, setChat, setLines, setDetails, setDrawer } = useStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const abort = useRef<AbortController>(null);

  useEffect(() => {
    if (chat && window.matchMedia("(pointer: fine)").matches) field.current?.focus();
    const full = chat && window.matchMedia("(max-width: 640px)").matches;
    pauseScroll(full);
    document.body.classList.toggle("chat-open", chat);
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setChat(false);
      opener.current?.focus();
    };
    if (chat) window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [chat, setChat]);
  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [messages, busy, chat]);

  const patch = (fn: (m: Message) => Message) => setMessages((all) => all.map((m, i) => (i === all.length - 1 ? fn(m) : m)));

  async function send(text: string) {
    text = text.trim();
    if (!text || busy) return;
    const history: Message[] = [...messages, { role: "user", text }];
    setMessages([...history, { role: "assistant", text: "" }]);
    setInput("");
    setBusy(true);
    const local = () => {
      const r = answer(text, lang);
      patch(() => ({ role: "assistant", text: r.text, handoff: r.handoff, goto: r.goto }));
    };
    try {
      if (offline) return local();
      abort.current = new AbortController();
      const state = await ask(history, lang, (e) => {
        if (e.type === "text") patch((m) => ({ ...m, text: m.text + e.delta }));
        else if (e.type === "order") patch((m) => ({ ...m, text: m.text || t.miga.drafted, order: e }));
        else if (e.type === "handoff") patch((m) => ({ ...m, text: t.miga.handoffText, order: undefined, handoff: text }));
        else if (e.type === "error") patch((m) => ({ ...m, text: t.miga.error, handoff: text }));
      }, abort.current.signal);
      if (state === "offline") { setOffline(true); local(); }
      if (state === "rate") patch((m) => ({ ...m, text: t.miga.rate, handoff: text }));
      if (state === "broken") patch((m) => ({ ...m, text: t.miga.error, handoff: text }));
    } catch {
      if (!abort.current?.signal.aborted) local();
    } finally {
      setBusy(false);
    }
  }

  const review = (o: NonNullable<Message["order"]>) => {
    setLines(o.lines);
    const given = Object.fromEntries(Object.entries(o.details).filter(([, v]) => v));
    setDetails({ ...emptyDetails, ...given });
    setChat(false);
    setDrawer(true);
  };

  return (
    <>
      <button ref={opener} className={chat ? "miga-fab hidden" : "miga-fab"} onClick={() => setChat(true)}>
        <ChatIcon /> {t.miga.open}
      </button>
      {chat && (
        <section className="miga-panel" role="dialog" aria-label={`${t.miga.name}, ${t.miga.role}`}>
          <header>
            <img src="/brand/mark.svg" alt="" />
            <div><strong>{t.miga.name}</strong><span>{offline ? t.miga.offline : t.miga.role}</span></div>
            <button className="icon-btn" onClick={() => setChat(false)} aria-label={t.miga.close}><CloseIcon /></button>
          </header>
          <div ref={log} className="miga-log" aria-live="polite" aria-busy={busy}>
            <p className="bubble assistant">{t.miga.hello}</p>
            {messages.map((m, i) => (
              <div key={i} className={`turn ${m.role}`}>
                {m.text ? <p className={`bubble ${m.role}`}>{m.text}</p> : <p className="bubble assistant typing" aria-label={t.miga.typing}><i /><i /><i /></p>}
                {m.order && (
                  <div className="draft">
                    <strong>{t.miga.draft}</strong>
                    <ul>{m.order.lines.map((l, n) => <li key={n}>{lineLabel(l, lang)}</li>)}</ul>
                    <p>{total(m.order.lines)} Bs</p>
                    <button className="btn small" onClick={() => review(m.order!)}>{t.miga.review}</button>
                  </div>
                )}
                {m.goto && <a className="btn small ghost" href={m.goto.href} onClick={(e) => { e.preventDefault(); setChat(false); setTimeout(() => scrollToId(m.goto!.href), 60); }}>{m.goto.label}</a>}
                {m.handoff !== undefined && <a className="btn small whatsapp" href={whatsappUrl(m.handoff)} target="_blank" rel="noopener">{t.miga.handoff}</a>}
              </div>
            ))}
          </div>
          {!messages.length && (
            <div className="chips">{t.miga.chips.map((c) => <button key={c} onClick={() => send(c)}>{c}</button>)}</div>
          )}
          <form onSubmit={(e: FormEvent) => { e.preventDefault(); send(input); }}>
            <input ref={field} value={input} onChange={(e) => setInput(e.target.value)} placeholder={t.miga.input} aria-label={t.miga.input} maxLength={600} enterKeyHint="send" />
            <button className="icon-btn send" disabled={busy || !input.trim()} aria-label={t.miga.send}><SendIcon /></button>
          </form>
        </section>
      )}
    </>
  );
}
