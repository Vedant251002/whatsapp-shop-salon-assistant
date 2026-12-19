import { NextResponse } from "next/server";
import { z } from "zod";
import { setMode } from "@/lib/conversations";
import { staffName } from "@/lib/staff";

const Body = z.object({ mode: z.enum(["bot", "staff"]) });

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "mode must be 'bot' or 'staff'" }, { status: 400 });
  await setMode(Number(params.id), parsed.data.mode, staffName());
  return NextResponse.json({ ok: true });
}
