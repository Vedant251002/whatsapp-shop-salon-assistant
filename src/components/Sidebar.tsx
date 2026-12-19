"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Overview", icon: "▦" },
  { href: "/inbox", label: "Inbox", icon: "💬" },
  { href: "/bookings", label: "Appointments", icon: "📅" },
  { href: "/orders", label: "Orders", icon: "🛍️" },
  { href: "/catalog", label: "Products & services", icon: "🏷️" },
  { href: "/try", label: "Try it as a customer", icon: "📱" },
];

export function Sidebar() {
  const path = usePathname();
  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-white/10 bg-white/[0.04] px-4 py-6 md:flex">
      <div className="mb-8 flex items-center gap-3 px-2">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl logo-glow text-lg text-white">✦</div>
        <div>
          <p className="font-semibold leading-tight">Glow &amp; Grace</p>
          <p className="text-xs text-slate-400">WhatsApp assistant</p>
        </div>
      </div>
      <nav className="flex flex-col gap-1">
        {LINKS.map((l) => {
          const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${
                active ? "bg-emerald-500/10 font-medium text-emerald-300" : "text-slate-300 hover:bg-white/[0.06]"
              }`}
            >
              <span className="w-5 text-center">{l.icon}</span>
              {l.label}
            </Link>
          );
        })}
      </nav>
      <p className="mt-auto px-2 text-xs text-slate-500">Demo data. Fictional business.</p>
    </aside>
  );
}
