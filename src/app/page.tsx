import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatPhone, rupees } from "@/lib/format";
import { formatTime, localDayStart } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function Overview() {
  const today = localDayStart(0);
  const tomorrow = localDayStart(1);
  const weekAgo = new Date(Date.now() - 7 * 86_400_000);
  const [waiting, todays, orders, customers, botMessages] = await Promise.all([
    prisma.conversation.findMany({
      where: { needsStaff: true },
      include: { customer: true, messages: { orderBy: { id: "desc" }, take: 1 } },
      orderBy: { lastActivityAt: "desc" },
    }),
    prisma.booking.findMany({
      where: { status: "confirmed", start: { gte: today, lt: tomorrow } },
      include: { customer: true, service: true, staff: true },
      orderBy: { start: "asc" },
    }),
    prisma.order.findMany({ where: { status: "new" } }),
    prisma.customer.count({ where: { createdAt: { gte: weekAgo } } }),
    prisma.message.count({ where: { sender: "bot", createdAt: { gte: weekAgo } } }),
  ]);

  const stats = [
    { label: "Chats waiting for you", value: waiting.length, tone: waiting.length ? "text-amber-600" : "text-slate-900" },
    { label: "Appointments today", value: todays.length, tone: "text-slate-900" },
    { label: "Products kept aside", value: `${orders.length} · ${rupees(orders.reduce((s, o) => s + o.total, 0))}`, tone: "text-slate-900" },
    { label: "Replies sent by the bot this week", value: botMessages, tone: "text-emerald-700" },
  ];

  return (
    <div className="mx-auto max-w-6xl px-8 py-8">
      <h1 className="text-2xl font-semibold">Good to see you</h1>
      <p className="mt-1 text-sm text-slate-500">
        The assistant answers customers on WhatsApp. You only step in when someone asks for a person. {customers} new customers this week.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="card p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{s.label}</p>
            <p className={`mt-2 text-2xl font-semibold ${s.tone}`}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-semibold">Waiting for a person</h2>
          {waiting.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">Nobody is waiting. The bot is handling every chat.</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {waiting.map((c) => (
                <li key={c.id}>
                  <Link href={`/inbox/${c.id}`} className="flex items-start justify-between gap-4 py-3 hover:bg-slate-50">
                    <div>
                      <p className="text-sm font-medium">{c.customer.name ?? formatPhone(c.customer.phone)}</p>
                      <p className="line-clamp-1 text-sm text-slate-500">{c.messages[0]?.body}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">Reply</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Today&apos;s appointments</h2>
            <Link href="/bookings" className="text-sm text-emerald-700 hover:underline">
              Full schedule
            </Link>
          </div>
          <ul className="mt-3 divide-y divide-slate-100">
            {todays.map((b) => (
              <li key={b.id} className="flex items-center justify-between py-3 text-sm">
                <div className="flex items-center gap-3">
                  <span className="w-16 font-medium text-slate-700">{formatTime(b.start)}</span>
                  <div>
                    <p className="font-medium">{b.customer.name ?? formatPhone(b.customer.phone)}</p>
                    <p className="text-slate-500">{b.service.name}</p>
                  </div>
                </div>
                <span className="text-slate-500">{b.staff.name}</span>
              </li>
            ))}
            {todays.length === 0 && <li className="py-3 text-sm text-slate-500">No appointments today.</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}
