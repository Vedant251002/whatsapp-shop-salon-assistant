import { NextResponse } from "next/server";
import { z } from "zod";
import { staffReply } from "@/lib/conversations";
import { staffName } from "@/lib/staff";

const Body = z.object({ text: z.string().trim().min(1).max(4000) });

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Message text is required" }, { status: 400 });
  await staffReply(Number(params.id), parsed.data.text, staffName());
  return NextResponse.json({ ok: true });
}
