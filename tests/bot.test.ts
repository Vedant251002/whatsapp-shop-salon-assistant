import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "../src/lib/db";
import { handleIncoming, setMode, staffReply } from "../src/lib/conversations";
import { freeSlots } from "../src/lib/slots";

afterAll(() => prisma.$disconnect());

const talk = async (phone: string, ...lines: string[]) => {
  let last: string[] = [];
  for (const line of lines) last = await handleIncoming(phone, line, "Test Customer");
  return last.join("\n");
};

describe("booking an appointment", () => {
  it("books a free slot with a staff member who does that service", async () => {
    const reply = await talk("911111111111", "hi", "2", "3", "saturday"); // always open
    expect(reply).toMatch(/free times/i);
    const confirm = await talk("911111111111", "1");
    expect(confirm).toMatch(/Booked!/);
    const booking = await prisma.booking.findFirstOrThrow({
      where: { customer: { phone: "911111111111" } },
      include: { service: true, staff: true },
    });
    expect(booking.service.name).toBe("Classic facial");
    expect(booking.staff.kinds).toContain("beauty");
  });

  it("never offers a time that overlaps an existing booking for that person", async () => {
    const service = await prisma.service.findFirstOrThrow({ where: { name: "Hair spa" } });
    const slots = [...(await freeSlots(service.id, 0)), ...(await freeSlots(service.id, 1))];
    const bookings = await prisma.booking.findMany({ where: { status: "confirmed" } });
    for (const s of slots) {
      expect(bookings.some((b) => b.staffId === s.staffId && b.start < s.end && b.end > s.start)).toBe(false);
    }
  });

  it("lets the customer cancel", async () => {
    expect(await talk("911111111111", "3")).toMatch(/upcoming bookings/i);
    expect(await talk("911111111111", "cancel 1")).toMatch(/cancelled/);
  });
});

describe("shopping", () => {
  it("finds the best-matching product and keeps it aside", async () => {
    const list = await talk("922222222222", "Do you have hair serum?");
    expect(list).toContain("Argan hair serum");
    expect(list).not.toContain("Vitamin C");
    expect(await talk("922222222222", "1", "buy")).toMatch(/kept \*Argan hair serum/);
  });
});

describe("hand-over to staff", () => {
  it("pauses the bot when the customer asks for a person, and resumes when handed back", async () => {
    await talk("933333333333", "I want to talk to someone");
    const convo = await prisma.conversation.findFirstOrThrow({ where: { customer: { phone: "933333333333" } } });
    expect(convo.mode).toBe("staff");
    expect(await handleIncoming("933333333333", "hello?")).toEqual([]); // bot stays quiet

    await staffReply(convo.id, "Hi, how can I help?", "Riya");
    await setMode(convo.id, "bot", "Riya");
    expect((await talk("933333333333", "4")).toLowerCase()).toContain("open");
  });
});
