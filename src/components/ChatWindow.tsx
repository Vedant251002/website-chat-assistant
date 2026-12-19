"use client";

import { useEffect, useRef, useState } from "react";

type Source = { title: string; url: string | null };
type Msg = { role: "visitor" | "assistant"; text: string; sources?: Source[]; askForContact?: boolean };

function visitorId() {
  let id = localStorage.getItem("chat-visitor");
  if (!id) {
    id = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
    localStorage.setItem("chat-visitor", id);
  }
  return id;
}

export function ChatWindow({ siteKey, name, greeting, color, page, suggestions }: { siteKey: string; name: string; greeting: string; color: string; page: string | null; suggestions: string[] }) {
  const [messages, setMessages] = useState<Msg[]>([{ role: "assistant", text: greeting }]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [leadSent, setLeadSent] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || busy) return;
    setInput("");
    setMessages((m) => [...m, { role: "visitor", text: message }]);
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteKey, visitorId: visitorId(), conversationId, pageUrl: page, message }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong");
      setConversationId(data.conversationId);
      setMessages((m) => [...m, { role: "assistant", ...data.reply }]);
    } catch (err) {
      setMessages((m) => [...m, { role: "assistant", text: err instanceof Error ? err.message : "Something went wrong. Please try again." }]);
    } finally {
      setBusy(false);
    }
  }

  const lastAsks = messages.at(-1)?.askForContact && !leadSent;

  return (
    <div className="flex h-screen flex-col bg-white/[0.04]">
      <header className="flex items-center justify-between px-4 py-3 text-white" style={{ background: color }}>
        <div>
          <p className="font-semibold">{name}</p>
          <p className="text-xs opacity-90">Usually answers instantly</p>
        </div>
        <button aria-label="Close chat" className="text-2xl leading-none opacity-90" onClick={() => window.parent.postMessage("chat-assistant:close", "*")}>
          ×
        </button>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto bg-white/[0.03] px-3 py-4">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "visitor" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm ${m.role === "visitor" ? "rounded-br-sm text-white" : "rounded-bl-sm bg-white/[0.04] text-slate-100 shadow-sm ring-1 ring-white/10"}`}
              style={m.role === "visitor" ? { background: color } : undefined}
            >
              {m.text}
              {m.sources && m.sources.length > 0 && (
                <div className="mt-2 border-t border-white/5 pt-1.5 text-xs text-slate-400">
                  From:{" "}
                  {m.sources.map((s, j) => (
                    <span key={j}>
                      {j > 0 && ", "}
                      {s.url ? (
                        <a href={s.url} target="_blank" rel="noreferrer" className="underline">
                          {s.title}
                        </a>
                      ) : (
                        s.title
                      )}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {busy && (
          <div className="flex">
            <div className="rounded-2xl rounded-bl-sm bg-white/[0.04] px-4 py-3 shadow-sm ring-1 ring-white/10">
              <span className="inline-flex gap-1">
                <i className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-500" />
                <i className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-500 [animation-delay:120ms]" />
                <i className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-500 [animation-delay:240ms]" />
              </span>
            </div>
          </div>
        )}
        {lastAsks && <LeadForm siteKey={siteKey} conversationId={conversationId} color={color} onDone={(text) => {
              setLeadSent(true);
              setMessages((m) => [...m, { role: "assistant", text }]);
            }} />}
        {messages.length === 1 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {suggestions.map((s) => (
              <button key={s} onClick={() => void send(s)} className="rounded-full border bg-white/[0.04] px-3 py-1.5 text-xs text-slate-200 hover:bg-white/[0.03]" style={{ borderColor: color }}>
                {s}
              </button>
            ))}
          </div>
        )}
        <div ref={bottom} />
      </div>

      <form
        className="flex gap-2 border-t border-white/10 p-3"
        onSubmit={(e) => {
          e.preventDefault();
          void send(input);
        }}
      >
        <input value={input} onChange={(e) => setInput(e.target.value)} maxLength={500} placeholder="Type your question…" className="input" aria-label="Your message" />
        <button className="btn rounded-lg px-4 text-white" style={{ background: color }} disabled={busy || !input.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}

function LeadForm({ siteKey, conversationId, color, onDone }: { siteKey: string; conversationId: number | null; color: string; onDone: (text: string) => void }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="space-y-2 rounded-2xl bg-white/[0.04] p-3 shadow-sm ring-1 ring-white/10"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setBusy(true);
        const res = await fetch("/api/lead", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ siteKey, visitorId: visitorId(), conversationId, name: f.get("name"), phone: f.get("phone"), email: f.get("email"), note: f.get("note") }),
        });
        const data = await res.json();
        setBusy(false);
        if (!res.ok) return setError(data.error ?? "Please check the form");
        onDone(data.text);
      }}
    >
      <input name="name" required placeholder="Your name" className="input" autoComplete="name" />
      <input name="phone" required placeholder="Phone number" className="input" inputMode="tel" autoComplete="tel" />
      <input name="email" type="email" placeholder="Email (optional)" className="input" autoComplete="email" />
      <input name="note" placeholder="Anything we should know? (optional)" className="input" />
      {error && <p className="text-xs text-rose-400">{error}</p>}
      <button className="btn w-full text-white" style={{ background: color }} disabled={busy}>
        {busy ? "Sending…" : "Request a call back"}
      </button>
    </form>
  );
}
