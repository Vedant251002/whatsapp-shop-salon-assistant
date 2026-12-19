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
      <div className="w-[380px] shrink-0 overflow-hidden rounded-[2.5rem] border-[10px] border-slate-800 bg-slate-800 shadow-[0_0_60px_-10px] shadow-emerald-500/40">
        <div className="flex items-center gap-3 bg-[#202c33] px-4 py-3 text-[#e9edef]">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-cyan-500 text-white">✦</div>
          <div>
            <p className="text-sm font-semibold leading-tight">Glow &amp; Grace Salon</p>
            <p className="text-[11px] text-[#8696a0]">{sending ? "typing…" : "Business account"}</p>
          </div>
        </div>
        <div className="wa-bg h-[520px] overflow-y-auto px-3 py-3">
          {messages.length === 0 && (
            <p className="mt-6 rounded-lg bg-[#182229] p-3 text-center text-xs text-[#ffd279]">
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
          className="flex gap-2 bg-[#202c33] px-3 py-2"
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Message"
            className="flex-1 rounded-full bg-[#2a3942] px-4 py-2 text-sm text-[#e9edef] placeholder:text-[#8696a0] focus:outline-none"
          />
          <button type="submit" className="flex h-9 w-9 items-center justify-center rounded-full bg-[#00a884] text-white" aria-label="Send">
            ➤
          </button>
        </form>
      </div>

      <div className="max-w-md space-y-5">
        <div className="card p-5">
          <p className="font-semibold">You are the customer</p>
          <p className="mt-1 text-sm text-slate-400">
            This phone talks to the same assistant your customers reach on WhatsApp. Open the Inbox in another tab to watch the chat arrive, or
            take it over and reply as staff.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <label className="flex flex-col gap-1">
              <span className="text-xs text-slate-400">Your name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} className="input" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs text-slate-400">Phone number</span>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                className="input"
              />
            </label>
          </div>
        </div>
        <div className="card p-5">
          <p className="text-sm font-semibold">Things to try</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {QUICK.map((q) => (
              <button key={q} onClick={() => send(q)} className="rounded-full bg-emerald-500/10 px-3 py-1.5 text-sm text-emerald-200 ring-1 ring-emerald-400/30 transition hover:bg-emerald-500/20 hover:shadow-[0_0_16px_-4px] hover:shadow-emerald-400">
                {q}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
