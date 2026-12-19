import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

const Body = z.object({ inStock: z.boolean() });

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "inStock must be true or false" }, { status: 400 });
  const product = await prisma.product.update({ where: { id: Number(params.id) }, data: { inStock: parsed.data.inStock } });
  return NextResponse.json(product);
}
