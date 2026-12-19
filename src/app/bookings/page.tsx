import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatPhone } from "@/lib/format";
import { formatDay, formatTime, localDayStart, toLocal } from "@/lib/time";

export const dynamic = "force-dynamic";

const HOUR_PX = 64;

export default async function Bookings({ searchParams }: { searchParams: { day?: string } }) {
  const dayOffset = Math.min(13, Math.max(0, Number(searchParams.day ?? 0) || 0));
  const start = localDayStart(dayOffset);
  const end = localDayStart(dayOffset + 1);
  const [business, staff, bookings] = await Promise.all([
    prisma.business.findUniqueOrThrow({ where: { id: 1 } }),
    prisma.staff.findMany({ orderBy: { id: "asc" } }),
    prisma.booking.findMany({
      where: { status: "confirmed", start: { gte: start, lt: end } },
      include: { customer: true, service: true },
    }),
  ]);
  const hours = Array.from({ length: business.closeHour - business.openHour }, (_, i) => business.openHour + i);
  const closed = business.closedDays.split(",").filter(Boolean).map(Number).includes(toLocal(start).getUTCDay());

  return (
    <div className="mx-auto max-w-6xl px-8 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Appointments</h1>
          <p className="mt-1 text-sm text-slate-500">Booked by customers on WhatsApp, shown by staff member.</p>
        </div>
        <div className="flex gap-2">
          {Array.from({ length: 7 }, (_, i) => (
            <Link
              key={i}
              href={`/bookings?day=${i}`}
              className={`rounded-lg px-3 py-1.5 text-sm ${i === dayOffset ? "bg-emerald-600 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"}`}
            >
              {formatDay(localDayStart(i))}
            </Link>
          ))}
        </div>
      </div>

      {closed ? (
        <div className="card mt-6 p-10 text-center text-slate-500">The salon is closed on this day.</div>
      ) : (
        <div className="card mt-6 overflow-hidden">
          <div className="grid" style={{ gridTemplateColumns: `72px repeat(${staff.length}, minmax(0, 1fr))` }}>
            <div className="border-b border-slate-200 bg-slate-50" />
            {staff.map((s) => (
              <div key={s.id} className="border-b border-l border-slate-200 bg-slate-50 px-4 py-3">
                <p className="text-sm font-semibold">{s.name}</p>
                <p className="text-xs text-slate-500">{s.role}</p>
              </div>
            ))}
            <div className="relative" style={{ height: hours.length * HOUR_PX }}>
              {hours.map((h, i) => (
                <div key={h} className="absolute right-2 text-xs text-slate-400" style={{ top: i * HOUR_PX + 4 }}>
                  {h > 12 ? h - 12 : h} {h >= 12 ? "PM" : "AM"}
                </div>
              ))}
            </div>
            {staff.map((s) => (
              <div key={s.id} className="relative border-l border-slate-200" style={{ height: hours.length * HOUR_PX }}>
                {hours.map((h, i) => (
                  <div key={h} className="absolute inset-x-0 border-t border-slate-100" style={{ top: i * HOUR_PX }} />
                ))}
                {bookings
                  .filter((b) => b.staffId === s.id)
                  .map((b) => {
                    const l = toLocal(b.start);
                    const top = (l.getUTCHours() - business.openHour + l.getUTCMinutes() / 60) * HOUR_PX;
                    const height = ((b.end.getTime() - b.start.getTime()) / 3_600_000) * HOUR_PX;
                    return (
                      <div
                        key={b.id}
                        className="absolute inset-x-2 overflow-hidden rounded-lg border-l-4 border-emerald-500 bg-emerald-50 px-2 py-1 text-xs"
                        style={{ top: top + 2, height: height - 4 }}
                      >
                        <p className="font-semibold text-emerald-900">{b.customer.name ?? formatPhone(b.customer.phone)}</p>
                        <p className="text-emerald-800">
                          {b.service.name} · {formatTime(b.start)}
                        </p>
                      </div>
                    );
                  })}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
