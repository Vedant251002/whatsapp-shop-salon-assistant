"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bubble, type ChatMessage } from "./Bubble";

interface ListItem {
  id: number;
  phone: string;
  name: string | null;
  mode: "bot" | "staff";
  takenOverBy: string | null;
  needsStaff: boolean;
  lastActivityAt: string;
  lastMessage: { sender: string; body: string } | null;
}

interface Detail {
  id: number;
  mode: "bot" | "staff";
  takenOverBy: string | null;
  customer: {
    phone: string;
    name: string | null;
    bookings: { id: number; start: string; service: { name: string }; staff: { name: string } }[];
    orders: { id: number; total: number; status: string; items: { product: { name: string } }[] }[];
  };
  messages: ChatMessage[];
}

const phone = (p: string) => (p.length === 12 && p.startsWith("91") ? `+91 ${p.slice(2, 7)} ${p.slice(7)}` : `+${p}`);
const when = (d: string) =>
  new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

export function Inbox({ activeId }: { activeId: number | null }) {
  const [items, setItems] = useState<ListItem[]>([]);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    const list = await fetch("/api/conversations").then((r) => r.json());
    setItems(list);
    if (activeId) setDetail(await fetch(`/api/conversations/${activeId}`).then((r) => (r.ok ? r.json() : null)));
  }, [activeId]);

  useEffect(() => {
    load();
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [detail?.messages.length]);

  async function send() {
    if (!draft.trim() || !activeId) return;
    setBusy(true);
    await fetch(`/api/conversations/${activeId}/reply`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: draft }),
    });
    setDraft("");
    setBusy(false);
    load();
  }

  async function toggleMode() {
    if (!detail) return;
    setBusy(true);
    await fetch(`/api/conversations/${detail.id}/mode`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: detail.mode === "bot" ? "staff" : "bot" }),
    });
    setBusy(false);
    load();
  }

  return (
    <div className="flex h-screen">
      <div className="w-80 shrink-0 overflow-y-auto border-r border-white/10 bg-white/[0.04]">
        <div className="border-b border-white/10 px-5 py-4">
          <h1 className="font-semibold">Inbox</h1>
          <p className="text-xs text-slate-400">Chats needing a person are shown first</p>
        </div>
        {items.map((c) => (
          <Link
            key={c.id}
            href={`/inbox/${c.id}`}
            className={`block border-b border-white/5 px-5 py-3 hover:bg-white/[0.03] ${c.id === activeId ? "bg-emerald-500/10" : ""}`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-sm font-medium">{c.name ?? phone(c.phone)}</p>
              {c.needsStaff ? (
                <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-300">Needs you</span>
              ) : c.mode === "staff" ? (
                <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-300">Staff</span>
              ) : (
                <span className="rounded-full bg-violet-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-violet-400">Bot</span>
              )}
            </div>
            <p className="mt-0.5 line-clamp-1 text-xs text-slate-400">
              {c.lastMessage?.sender === "bot" ? "Bot: " : c.lastMessage?.sender === "staff" ? "Staff: " : ""}
              {c.lastMessage?.body}
            </p>
          </Link>
        ))}
      </div>

      {detail ? (
        <div className="flex flex-1 flex-col">
          <header className="flex items-center justify-between border-b border-white/10 bg-white/[0.04] px-6 py-3">
            <div>
              <p className="font-semibold">{detail.customer.name ?? phone(detail.customer.phone)}</p>
              <p className="text-xs text-slate-400">
                {phone(detail.customer.phone)} ·{" "}
                {detail.mode === "staff" ? `Handled by ${detail.takenOverBy ?? "staff"}` : "Bot is replying"}
              </p>
            </div>
            <button onClick={toggleMode} disabled={busy} className={detail.mode === "staff" ? "btn-primary" : "btn-warning"}>
              {detail.mode === "staff" ? "Hand back to bot" : "Take over chat"}
            </button>
          </header>
          {detail.mode === "staff" && (
            <div className="bg-amber-500/10 px-6 py-2 text-center text-xs text-amber-300">
              The bot is paused for this customer. Your replies go straight to their WhatsApp.
            </div>
          )}
          <div className="flex flex-1 overflow-hidden">
            <div className="wa-bg flex-1 overflow-y-auto px-6 py-4">
              {detail.messages.map((m) => (
                <Bubble key={m.id} m={m} perspective="staff" />
              ))}
              <div ref={bottom} />
            </div>
            <aside className="hidden w-64 shrink-0 overflow-y-auto border-l border-white/10 bg-white/[0.04] p-4 text-sm xl:block">
              <p className="text-xs font-semibold uppercase text-slate-400">Upcoming appointments</p>
              {detail.customer.bookings.length === 0 && <p className="mt-2 text-slate-400">None</p>}
              {detail.customer.bookings.map((b) => (
                <div key={b.id} className="mt-2 rounded-lg bg-white/[0.03] p-2">
                  <p className="font-medium">{b.service.name}</p>
                  <p className="text-xs text-slate-400">
                    {when(b.start)} with {b.staff.name}
                  </p>
                </div>
              ))}
              <p className="mt-5 text-xs font-semibold uppercase text-slate-400">Kept aside</p>
              {detail.customer.orders.length === 0 && <p className="mt-2 text-slate-400">None</p>}
              {detail.customer.orders.map((o) => (
                <div key={o.id} className="mt-2 rounded-lg bg-white/[0.03] p-2">
                  <p className="font-medium">{o.items.map((i) => i.product.name).join(", ")}</p>
                  <p className="text-xs text-slate-400">
                    Order #{o.id} · ₹{o.total.toLocaleString("en-IN")} · {o.status}
                  </p>
                </div>
              ))}
            </aside>
          </div>
          <div className="flex gap-3 border-t border-white/10 bg-white/[0.04] px-6 py-3">
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              rows={2}
              placeholder={detail.mode === "staff" ? "Type your reply…" : "Type a reply to take over this chat…"}
              className="flex-1 resize-none rounded-lg border border-white/15 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
            <button onClick={send} disabled={busy || !draft.trim()} className="btn-primary self-end">
              Send
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center text-sm text-slate-400">Choose a chat on the left.</div>
      )}
    </div>
  );
}
