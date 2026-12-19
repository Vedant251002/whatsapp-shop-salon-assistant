// Business-local time helpers. The shop's clock is a fixed UTC offset
// (India has no daylight saving), set with BUSINESS_UTC_OFFSET_MINUTES.
export const OFFSET_MIN = Number(process.env.BUSINESS_UTC_OFFSET_MINUTES ?? 330);

/** A Date shifted so that its UTC fields read as the business's local clock. */
export function toLocal(d: Date): Date {
  return new Date(d.getTime() + OFFSET_MIN * 60_000);
}

/** Build a real instant from a local calendar date and local hour/minute. */
export function fromLocal(year: number, month: number, day: number, hour = 0, minute = 0): Date {
  return new Date(Date.UTC(year, month, day, hour, minute) - OFFSET_MIN * 60_000);
}

/** Local midnight of the day that is `daysAhead` days from now. */
export function localDayStart(daysAhead = 0, now = new Date()): Date {
  const l = toLocal(now);
  return fromLocal(l.getUTCFullYear(), l.getUTCMonth(), l.getUTCDate() + daysAhead);
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatTime(d: Date): string {
  const l = toLocal(d);
  const h = l.getUTCHours();
  const m = l.getUTCMinutes();
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${h12} ${suffix}` : `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function formatDay(d: Date, now = new Date()): string {
  const l = toLocal(d);
  const today = toLocal(localDayStart(0, now));
  const diff = Math.round((Date.UTC(l.getUTCFullYear(), l.getUTCMonth(), l.getUTCDate()) - today.getTime()) / 86_400_000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  return `${DAYS[l.getUTCDay()].slice(0, 3)} ${l.getUTCDate()} ${MONTHS[l.getUTCMonth()]}`;
}

export function weekdayName(n: number): string {
  return DAYS[n];
}

export function localWeekday(d: Date): number {
  return toLocal(d).getUTCDay();
}
