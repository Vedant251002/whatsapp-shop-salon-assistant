// Appointment availability: free start times for a service on a given day,
// across all staff, honouring opening hours and existing bookings.
import { prisma } from "./db";
import { fromLocal, localDayStart, localWeekday, toLocal } from "./time";

export interface Slot {
  start: Date;
  end: Date;
  staffId: number;
  staffName: string;
}

const STEP_MIN = 30;

export async function freeSlots(serviceId: number, daysAhead: number, now = new Date()): Promise<Slot[]> {
  const [business, service, staff] = await Promise.all([
    prisma.business.findUniqueOrThrow({ where: { id: 1 } }),
    prisma.service.findUniqueOrThrow({ where: { id: serviceId } }),
    prisma.staff.findMany({ orderBy: { id: "asc" } }),
  ]);

  const dayStart = localDayStart(daysAhead, now);
  const closed = business.closedDays.split(",").filter(Boolean).map(Number);
  if (closed.includes(localWeekday(dayStart))) return [];

  const l = toLocal(dayStart);
  const open = fromLocal(l.getUTCFullYear(), l.getUTCMonth(), l.getUTCDate(), business.openHour);
  const close = fromLocal(l.getUTCFullYear(), l.getUTCMonth(), l.getUTCDate(), business.closeHour);

  const bookings = await prisma.booking.findMany({
    where: { status: "confirmed", start: { lt: close }, end: { gt: open } },
  });

  // Earliest start: opening time, or 30 minutes from now rounded up to the step.
  const soonest = new Date(Math.ceil((now.getTime() + 30 * 60_000) / (STEP_MIN * 60_000)) * STEP_MIN * 60_000);
  const slots: Slot[] = [];
  for (let t = open.getTime(); t + service.durationMin * 60_000 <= close.getTime(); t += STEP_MIN * 60_000) {
    if (t < soonest.getTime()) continue;
    const start = new Date(t);
    const end = new Date(t + service.durationMin * 60_000);
    const free = staff.find(
      (s) =>
        s.kinds.split(",").includes(service.kind) &&
        !bookings.some((b) => b.staffId === s.id && b.start < end && b.end > start)
    );
    if (free) slots.push({ start, end, staffId: free.id, staffName: free.name });
  }
  return slots;
}

/** A few well-spread options rather than every half hour. */
export function pickSuggestions(slots: Slot[], count = 4): Slot[] {
  if (slots.length <= count) return slots;
  const picked: Slot[] = [];
  const step = (slots.length - 1) / (count - 1);
  for (let i = 0; i < count; i++) picked.push(slots[Math.round(i * step)]);
  return picked;
}
