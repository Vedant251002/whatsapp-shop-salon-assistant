import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const conversation = await prisma.conversation.findUnique({
    where: { id },
    include: {
      customer: {
        include: {
          bookings: { where: { status: "confirmed", start: { gte: new Date() } }, include: { service: true, staff: true }, orderBy: { start: "asc" } },
          orders: { include: { items: { include: { product: true } } }, orderBy: { id: "desc" }, take: 3 },
        },
      },
      messages: { orderBy: { id: "asc" } },
    },
  });
  if (!conversation) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(conversation);
}
