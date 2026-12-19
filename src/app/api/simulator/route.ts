// Lets anyone try the assistant in the browser, playing the customer, without
// a WhatsApp number. Goes through exactly the same code as real messages.
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { handleIncoming } from "@/lib/conversations";

export const dynamic = "force-dynamic";

const Body = z.object({
  phone: z.string().regex(/^\d{8,15}$/),
  name: z.string().trim().max(60).optional(),
  text: z.string().trim().min(1).max(1000),
});

async function messagesFor(phone: string) {
  const customer = await prisma.customer.findUnique({
    where: { phone },
    include: { conversation: { include: { messages: { orderBy: { id: "asc" } } } } },
  });
  return customer?.conversation?.messages ?? [];
}

export async function GET(req: Request) {
  const phone = new URL(req.url).searchParams.get("phone") ?? "";
  return NextResponse.json(await messagesFor(phone));
}

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid message" }, { status: 400 });
  await handleIncoming(parsed.data.phone, parsed.data.text, parsed.data.name || undefined);
  return NextResponse.json(await messagesFor(parsed.data.phone));
}
