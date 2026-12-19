import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const conversations = await prisma.conversation.findMany({
    orderBy: [{ needsStaff: "desc" }, { lastActivityAt: "desc" }],
    include: {
      customer: true,
      messages: { orderBy: { id: "desc" }, take: 1 },
    },
  });
  return NextResponse.json(
    conversations.map((c) => ({
      id: c.id,
      phone: c.customer.phone,
      name: c.customer.name,
      mode: c.mode,
      takenOverBy: c.takenOverBy,
      needsStaff: c.needsStaff,
      lastActivityAt: c.lastActivityAt,
      lastMessage: c.messages[0] ? { sender: c.messages[0].sender, body: c.messages[0].body } : null,
    }))
  );
}
