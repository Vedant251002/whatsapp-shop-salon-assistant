// Demo data: a fictional salon and beauty store in Ahmedabad, with a few real
// conversations played through the bot so the dashboard has something to show.
// Re-running wipes and recreates everything.
import { prisma } from "../src/lib/db";
import { handleIncoming, staffReply } from "../src/lib/conversations";
import { fromLocal, localDayStart, toLocal } from "../src/lib/time";

async function reset() {
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.product.deleteMany();
  await prisma.service.deleteMany();
  await prisma.staff.deleteMany();
  await prisma.business.deleteMany();
}

async function main() {
  await reset();

  await prisma.business.create({
    data: {
      id: 1,
      name: "Glow & Grace Salon",
      tagline: "Hair, skin and beauty studio with its own beauty store",
      address: "12 Lotus Arcade, CG Road, Ahmedabad",
      mapsUrl: "https://maps.google.com/?q=CG+Road+Ahmedabad",
      openHour: 10,
      closeHour: 20,
      closedDays: "2", // closed on Tuesdays
    },
  });

  await prisma.service.createMany({
    data: [
      { name: "Haircut and styling", durationMin: 45, price: 600, kind: "hair" },
      { name: "Hair spa", durationMin: 60, price: 1200, kind: "hair" },
      { name: "Classic facial", durationMin: 60, price: 1500, kind: "beauty" },
      { name: "Manicure", durationMin: 45, price: 700, kind: "beauty" },
      { name: "Bridal makeup trial", durationMin: 90, price: 3500, kind: "beauty" },
    ],
  });

  await prisma.staff.createMany({
    data: [
      { name: "Riya", role: "Senior stylist", kinds: "hair,beauty" },
      { name: "Imran", role: "Hair stylist", kinds: "hair" },
      { name: "Pooja", role: "Beautician", kinds: "beauty" },
    ],
  });

  await prisma.product.createMany({
    data: [
      { name: "Argan hair serum 100 ml", category: "Hair care", price: 549, emoji: "💧", description: "Light serum for frizz control and shine. Suits all hair types." },
      { name: "Keratin repair shampoo 300 ml", category: "Hair care", price: 699, emoji: "🧴", description: "Sulphate-free shampoo for dry and treated hair." },
      { name: "Onion hair oil 200 ml", category: "Hair care", price: 399, emoji: "🫙", description: "Cold-pressed oil blend that helps reduce hair fall." },
      { name: "Vitamin C face serum 30 ml", category: "Skin care", price: 899, emoji: "🍊", description: "Brightening serum for dull skin. Use every morning." },
      { name: "Sunscreen gel SPF 50", category: "Skin care", price: 499, emoji: "☀️", description: "Non-greasy, water-resistant sunscreen for daily use." },
      { name: "Aloe vera face wash 150 ml", category: "Skin care", price: 299, emoji: "🌿", description: "Gentle daily cleanser for oily and combination skin." },
      { name: "Bridal glow gift box", category: "Gift sets", price: 2499, emoji: "🎁", description: "Face serum, sheet masks and lip balm in a gift box." },
      { name: "Hair care trio", category: "Gift sets", price: 1399, emoji: "🎀", description: "Shampoo, conditioner and serum, saving 20%." },
    ],
  });

  // Existing appointments so today's and tomorrow's schedule look real.
  const services = await prisma.service.findMany();
  const staff = await prisma.staff.findMany();
  const walkIns = ["919825011001", "919825011002", "919825011003", "919825011004", "919825011005", "919825011006"];
  const names = ["Nisha Patel", "Aarav Shah", "Zoya Khan", "Devanshi Mehta", "Harsh Trivedi", "Simran Kaur"];
  const plan = [
    { day: 0, hour: 11, minute: 0, s: 0, st: 1 },
    { day: 0, hour: 12, minute: 30, s: 2, st: 2 },
    { day: 0, hour: 15, minute: 0, s: 1, st: 0 },
    { day: 0, hour: 17, minute: 30, s: 3, st: 2 },
    { day: 1, hour: 10, minute: 30, s: 4, st: 0 },
    { day: 1, hour: 14, minute: 0, s: 0, st: 1 },
  ];
  for (const [i, p] of plan.entries()) {
    const customer = await prisma.customer.create({ data: { phone: walkIns[i], name: names[i] } });
    const l = toLocal(localDayStart(p.day));
    const start = fromLocal(l.getUTCFullYear(), l.getUTCMonth(), l.getUTCDate(), p.hour, p.minute);
    const service = services[p.s];
    await prisma.booking.create({
      data: {
        customerId: customer.id,
        serviceId: service.id,
        staffId: staff[p.st].id,
        start,
        end: new Date(start.getTime() + service.durationMin * 60_000),
      },
    });
  }

  // Conversations played through the real bot.
  const chat = async (phone: string, name: string, lines: string[]) => {
    for (const line of lines) await handleIncoming(phone, line, name);
  };
  await chat("919898012345", "Ananya Desai", ["Hi", "2", "1", "2", "2"]);
  await chat("919727054321", "Karan Joshi", ["Do you have hair serum?", "1", "buy"]);
  await chat("919924067890", "Rahul Verma", ["What are your timings?"]);
  await chat("919879011223", "Meera Iyer", ["Hello", "I want to talk to someone about bridal packages"]);
  const meera = await prisma.customer.findUniqueOrThrow({ where: { phone: "919879011223" }, include: { conversation: true } });
  await staffReply(
    meera.conversation!.id,
    "Hi Meera, this is Riya. Congratulations! Our bridal package includes a makeup trial, the wedding-day look and a pre-bridal facial. When is the big day?",
    "Riya"
  );
  await handleIncoming("919879011223", "It's on 14 February. Can I come for the trial next week?", "Meera Iyer");

  console.log("Demo data ready.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
