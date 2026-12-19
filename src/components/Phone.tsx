"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Bubble, type ChatMessage } from "./Bubble";

const QUICK = ["Hi", "1", "2", "Do you have sunscreen?", "What are your timings?", "Talk to someone"];

export function Phone() {
  const [phone, setPhone] = useState("919900012345");
  const [name, setName] = useState("Priya");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/simulator?phone=${phone}`);
    if (res.ok) setMessages(await res.json());
  }, [phone]);

  useEffect(() => {
    load();
    const t = setInterval(load, 3000); // shows staff replies sent from the inbox
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  async function send(body: string) {
    if (!body.trim() || sending) return;
    setSending(true);
    setText("");
    setMessages((m) => [...m, { id: -Date.now(), sender: "customer", body, createdAt: new Date().toISOString() }]);
    const res = await fetch("/api/simulator", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, name, text: body }),
    });
    if (res.ok) setMessages(await res.json());
    setSending(false);
  }

  return (
    <div className="flex flex-col items-center gap-6 lg:flex-row lg:items-start">
      <div className="w-[380px] shrink-0 overflow-hidden rounded-[2.5rem] border-[10px] border-slate-900 bg-slate-900 shadow-2xl">
        <div className="flex items-center gap-3 bg-[#075e54] px-4 py-3 text-white">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-200 text-emerald-900">✦</div>
          <div>
            <p className="text-sm font-semibold leading-tight">Glow &amp; Grace Salon</p>
            <p className="text-[11px] text-emerald-100">{sending ? "typing…" : "Business account"}</p>
          </div>
        </div>
        <div className="wa-bg h-[520px] overflow-y-auto px-3 py-3">
          {messages.length === 0 && (
            <p className="mt-6 rounded-lg bg-[#fff5c4] p-3 text-center text-xs text-slate-600">
              Send <strong>Hi</strong> to start, just like a customer would on WhatsApp.
            </p>
          )}
          {messages.map((m) => (
            <Bubble key={m.id} m={m} perspective="customer" />
          ))}
          <div ref={bottom} />
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(text);
          }}
          className="flex gap-2 bg-[#f0f2f5] px-3 py-2"
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Message"
            className="flex-1 rounded-full bg-white px-4 py-2 text-sm focus:outline-none"
          />
          <button type="submit" className="flex h-9 w-9 items-center justify-center rounded-full bg-[#00a884] text-white" aria-label="Send">
            ➤
          </button>
        </form>
      </div>

      <div className="max-w-md space-y-5">
        <div className="card p-5">
          <p className="font-semibold">You are the customer</p>
          <p className="mt-1 text-sm text-slate-500">
            This phone talks to the same assistant your customers reach on WhatsApp. Open the Inbox in another tab to watch the chat arrive, or
            take it over and reply as staff.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <label className="flex flex-col gap-1">
              <span className="text-xs text-slate-500">Your name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs text-slate-500">Phone number</span>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                className="rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>
          </div>
        </div>
        <div className="card p-5">
          <p className="text-sm font-semibold">Things to try</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {QUICK.map((q) => (
              <button key={q} onClick={() => send(q)} className="rounded-full bg-emerald-50 px-3 py-1.5 text-sm text-emerald-800 hover:bg-emerald-100">
                {q}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
