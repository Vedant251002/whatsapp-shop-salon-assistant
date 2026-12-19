// The WhatsApp assistant's brain: a small, predictable state machine for the
// things customers ask most (products, appointments, timings), with a clean
// hand-over to staff. Free-form questions can optionally go to an AI model
// (see ai.ts); without a key the bot simply shows the menu again.
import type { Customer } from "@prisma/client";
import { prisma } from "./db";
import { askAi } from "./ai";
import { rupees } from "./format";
import { freeSlots, pickSuggestions } from "./slots";
import { formatDay, formatTime, localDayStart, weekdayName } from "./time";

export interface BotState {
  flow?: "book" | "shop" | "cancel";
  step?: "service" | "day" | "slot" | "category" | "product" | "buy" | "confirm-cancel";
  serviceId?: number;
  category?: string;
  categories?: string[];
  productIds?: number[];
  productId?: number;
  options?: { start: string; end: string; staffId: number }[];
  bookingId?: number;
}

export interface BotResult {
  replies: string[];
  state: BotState;
  handover?: boolean;
}

const MENU = [
  "Reply with a number:",
  "1️⃣ Shop products",
  "2️⃣ Book an appointment",
  "3️⃣ My bookings",
  "4️⃣ Timings & location",
  "5️⃣ Talk to our team",
].join("\n");

const has = (text: string, words: string[]) => words.some((w) => new RegExp(`\\b${w}`, "i").test(text));
const numberIn = (text: string): number | null => {
  const m = text.trim().match(/^(\d{1,2})\b/);
  return m ? Number(m[1]) : null;
};

async function businessName(): Promise<string> {
  const b = await prisma.business.findUnique({ where: { id: 1 } });
  return b?.name ?? "our shop";
}

async function welcome(customer: Customer): Promise<BotResult> {
  const name = customer.name ? ` ${customer.name.split(" ")[0]}` : "";
  return {
    replies: [`Hi${name}! Welcome to *${await businessName()}* 👋\nI can show products, book appointments and answer common questions.\n\n${MENU}`],
    state: {},
  };
}

async function timings(): Promise<BotResult> {
  const b = await prisma.business.findUniqueOrThrow({ where: { id: 1 } });
  const closed = b.closedDays.split(",").filter(Boolean).map((d) => weekdayName(Number(d)));
  const hours = `${b.openHour > 12 ? b.openHour - 12 : b.openHour} ${b.openHour >= 12 ? "PM" : "AM"} to ${b.closeHour > 12 ? b.closeHour - 12 : b.closeHour} ${b.closeHour >= 12 ? "PM" : "AM"}`;
  return {
    replies: [
      `🕙 We're open every day from ${hours}${closed.length ? `, except ${closed.join(" and ")}` : ""}.\n📍 ${b.address}\n${b.mapsUrl}\n\nType *menu* to see everything I can do.`,
    ],
    state: {},
  };
}

async function servicesList(): Promise<BotResult> {
  const services = await prisma.service.findMany({ orderBy: { id: "asc" } });
  const lines = services.map((s, i) => `${i + 1}. ${s.name}: ${rupees(s.price)} (${s.durationMin} min)`);
  return {
    replies: [`Which service would you like to book?\n\n${lines.join("\n")}\n\nReply with the number.`],
    state: { flow: "book", step: "service" },
  };
}

function dayQuestion(serviceName: string): string {
  return `Great, *${serviceName}*. Which day suits you?\n\n1. Today\n2. Tomorrow\n3. Day after tomorrow\n\nOr type a day, like *Saturday*.`;
}

function parseDay(text: string): number | null {
  const t = text.toLowerCase();
  const n = numberIn(t);
  if (n && n >= 1 && n <= 3 && t.trim().length <= 2) return n - 1;
  if (/\btoday\b/.test(t)) return 0;
  if (/day after/.test(t)) return 2;
  if (/\b(tomorrow|tmrw|kal)\b/.test(t)) return 1;
  const days = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  const idx = days.findIndex((d) => new RegExp(`\\b${d}`).test(t));
  if (idx >= 0) {
    const todayIdx = new Date(localDayStart(0).getTime() + 12 * 3600_000).getUTCDay();
    return (idx - todayIdx + 7) % 7 || 7;
  }
  return null;
}

async function offerSlots(serviceId: number, daysAhead: number): Promise<BotResult> {
  const service = await prisma.service.findUniqueOrThrow({ where: { id: serviceId } });
  const slots = pickSuggestions(await freeSlots(serviceId, daysAhead));
  const dayLabel = formatDay(localDayStart(daysAhead));
  const when = dayLabel === "Today" || dayLabel === "Tomorrow" ? dayLabel.toLowerCase() : `on ${dayLabel}`;
  if (slots.length === 0) {
    return {
      replies: [`Sorry, there are no free slots for ${service.name} ${when}. Please choose another day.\n\n1. Today\n2. Tomorrow\n3. Day after tomorrow`],
      state: { flow: "book", step: "day", serviceId },
    };
  }
  const lines = slots.map((s, i) => `${i + 1}. ${formatTime(s.start)} with ${s.staffName}`);
  return {
    replies: [`Here are the free times ${when}:\n\n${lines.join("\n")}\n\nReply with the number to confirm.`],
    state: {
      flow: "book",
      step: "slot",
      serviceId,
      options: slots.map((s) => ({ start: s.start.toISOString(), end: s.end.toISOString(), staffId: s.staffId })),
    },
  };
}

async function confirmSlot(customer: Customer, state: BotState, choice: number): Promise<BotResult> {
  const option = state.options?.[choice - 1];
  if (!option || !state.serviceId) return { replies: ["Please reply with one of the numbers above."], state };
  const start = new Date(option.start);
  const end = new Date(option.end);
  const clash = await prisma.booking.findFirst({
    where: { staffId: option.staffId, status: "confirmed", start: { lt: end }, end: { gt: start } },
  });
  if (clash) {
    const again = await offerSlots(state.serviceId, Math.max(0, Math.round((start.getTime() - localDayStart(0).getTime()) / 86_400_000)));
    return { replies: ["Sorry, someone just booked that time.", ...again.replies], state: again.state };
  }
  const booking = await prisma.booking.create({
    data: { customerId: customer.id, serviceId: state.serviceId, staffId: option.staffId, start, end },
    include: { service: true, staff: true },
  });
  return {
    replies: [
      `✅ *Booked!*\n${booking.service.name} with ${booking.staff.name}\n${formatDay(start)}, ${formatTime(start)}\n${rupees(booking.service.price)}, pay at the salon.\n\nWe'll see you then. Reply *3* any time to see or cancel your booking.`,
    ],
    state: {},
  };
}

async function myBookings(customer: Customer): Promise<BotResult> {
  const upcoming = await prisma.booking.findMany({
    where: { customerId: customer.id, status: "confirmed", start: { gte: new Date() } },
    include: { service: true, staff: true },
    orderBy: { start: "asc" },
  });
  if (upcoming.length === 0) {
    return { replies: ["You have no upcoming bookings. Reply *2* to book an appointment."], state: {} };
  }
  const lines = upcoming.map((b, i) => `${i + 1}. ${b.service.name}, ${formatDay(b.start)} ${formatTime(b.start)} with ${b.staff.name}`);
  return {
    replies: [`Your upcoming bookings:\n\n${lines.join("\n")}\n\nTo cancel one, reply *cancel* and its number, for example *cancel 1*.`],
    state: { flow: "cancel", step: "confirm-cancel" },
  };
}

async function cancelBooking(customer: Customer, choice: number): Promise<BotResult> {
  const upcoming = await prisma.booking.findMany({
    where: { customerId: customer.id, status: "confirmed", start: { gte: new Date() } },
    include: { service: true },
    orderBy: { start: "asc" },
  });
  const booking = upcoming[choice - 1];
  if (!booking) return { replies: ["I couldn't find that booking. Reply *3* to see your bookings."], state: {} };
  await prisma.booking.update({ where: { id: booking.id }, data: { status: "cancelled" } });
  return {
    replies: [`Your ${booking.service.name} on ${formatDay(booking.start)} at ${formatTime(booking.start)} is cancelled. Reply *2* if you'd like to book another time.`],
    state: {},
  };
}

async function categories(): Promise<BotResult> {
  const rows = await prisma.product.findMany({ where: { inStock: true }, select: { category: true }, distinct: ["category"], orderBy: { category: "asc" } });
  const cats = rows.map((r) => r.category);
  return {
    replies: [`What are you looking for?\n\n${cats.map((c, i) => `${i + 1}. ${c}`).join("\n")}\n\nReply with the number, or type a product name.`],
    state: { flow: "shop", step: "category", categories: cats },
  };
}

async function productList(where: { category?: string; ids?: number[] }, title: string): Promise<BotResult> {
  const products = await prisma.product.findMany({
    where: { inStock: true, ...(where.category ? { category: where.category } : {}), ...(where.ids ? { id: { in: where.ids } } : {}) },
    orderBy: { price: "asc" },
  });
  if (products.length === 0) return { replies: ["Sorry, that's out of stock right now. Type *menu* to see other options."], state: {} };
  const lines = products.map((p, i) => `${i + 1}. ${p.emoji} ${p.name}: ${rupees(p.price)}`);
  return {
    replies: [`*${title}*\n\n${lines.join("\n")}\n\nReply with a number to see details.`],
    state: { flow: "shop", step: "product", productIds: products.map((p) => p.id) },
  };
}

async function productDetail(productId: number): Promise<BotResult> {
  const p = await prisma.product.findUniqueOrThrow({ where: { id: productId } });
  return {
    replies: [`${p.emoji} *${p.name}*\n${p.description}\nPrice: ${rupees(p.price)}\n\nReply *buy* to keep one aside for you to collect from the shop, or *menu* to go back.`],
    state: { flow: "shop", step: "buy", productId },
  };
}

async function reserveProduct(customer: Customer, productId: number): Promise<BotResult> {
  const p = await prisma.product.findUniqueOrThrow({ where: { id: productId } });
  const order = await prisma.order.create({
    data: { customerId: customer.id, total: p.price, items: { create: [{ productId: p.id, quantity: 1, price: p.price }] } },
  });
  return {
    replies: [`🛍️ Done! We've kept *${p.name}* aside for you (order #${order.id}).\nPay ${rupees(p.price)} when you collect it from the shop. Anything else? Type *menu*.`],
    state: {},
  };
}

async function searchProducts(text: string): Promise<number[]> {
  const words = (text.toLowerCase().match(/[a-z]{4,}/g) ?? []).map((w) => w.replace(/s$/, ""));
  if (words.length === 0) return [];
  const products = await prisma.product.findMany({ where: { inStock: true } });
  const scored = products
    .map((p) => ({ id: p.id, score: words.filter((w) => `${p.name} ${p.category}`.toLowerCase().includes(w)).length }))
    .filter((p) => p.score > 0);
  const best = Math.max(0, ...scored.map((p) => p.score));
  return scored.filter((p) => p.score === best).map((p) => p.id);
}

export async function handleMessage(customer: Customer, text: string, state: BotState): Promise<BotResult> {
  const t = text.trim();
  const lower = t.toLowerCase();
  const n = numberIn(t);

  // Words that work from anywhere in a conversation.
  if (/^(hi|hii+|hello|hey|namaste|menu|start|help)\b/i.test(t)) return welcome(customer);
  if ((n === 5 && !state.flow) || has(lower, ["human", "agent", "person", "staff", "someone", "call me", "talk to"])) {
    return {
      replies: ["Sure. I've let our team know and someone will reply here shortly. 🙏"],
      state: {},
      handover: true,
    };
  }

  // Continue an open flow.
  if (state.flow === "book") {
    if (state.step === "service") {
      const services = await prisma.service.findMany({ orderBy: { id: "asc" } });
      const picked = n ? services[n - 1] : services.find((s) => lower.includes(s.name.toLowerCase().split(" ")[0]));
      if (picked) return { replies: [dayQuestion(picked.name)], state: { flow: "book", step: "day", serviceId: picked.id } };
    } else if (state.step === "day" && state.serviceId) {
      const day = parseDay(t);
      if (day !== null) return offerSlots(state.serviceId, day);
    } else if (state.step === "slot" && n) {
      return confirmSlot(customer, state, n);
    }
  }
  if (state.flow === "shop") {
    if (state.step === "category" && n && state.categories?.[n - 1]) {
      const cat = state.categories[n - 1];
      return productList({ category: cat }, cat);
    }
    if (state.step === "product" && n && state.productIds?.[n - 1]) return productDetail(state.productIds[n - 1]);
    if (state.step === "buy" && state.productId && /\b(buy|yes|ok|reserve|order)\b/i.test(lower)) {
      return reserveProduct(customer, state.productId);
    }
  }
  const cancel = lower.match(/^cancel\s*(\d+)?/);
  if (cancel) return cancelBooking(customer, Number(cancel[1] ?? 1));

  // Fresh requests.
  if (n === 1 || has(lower, ["product", "shop", "buy", "catalog", "catalogue"])) return categories();
  if (n === 2 || has(lower, ["book", "appointment", "slot", "haircut", "facial", "manicure", "pedicure"])) {
    const services = await prisma.service.findMany({ orderBy: { id: "asc" } });
    const named = services.find((s) => lower.includes(s.name.toLowerCase().split(" ")[0]));
    if (named) return { replies: [dayQuestion(named.name)], state: { flow: "book", step: "day", serviceId: named.id } };
    return servicesList();
  }
  if (n === 3 || has(lower, ["my booking", "my appointment", "bookings"])) return myBookings(customer);
  if (n === 4 || has(lower, ["timing", "hours", "open", "close", "address", "location", "where"])) return timings();
  if (has(lower, ["price", "rate", "charges", "cost", "how much"]) && has(lower, ["service", "hair", "facial", "spa", "wax", "threading"])) {
    return servicesList();
  }

  const matches = await searchProducts(lower);
  if (matches.length > 0) return productList({ ids: matches }, "Here's what we have");

  const ai = await askAi(t);
  if (ai) return { replies: [ai], state: {} };
  return { replies: [`Sorry, I didn't quite get that.\n\n${MENU}`], state: {} };
}
