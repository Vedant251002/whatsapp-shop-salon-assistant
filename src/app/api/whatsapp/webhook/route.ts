// WhatsApp Cloud API webhook. In Meta's app dashboard, set the callback URL to
// https://<your-domain>/api/whatsapp/webhook and the verify token to
// WHATSAPP_VERIFY_TOKEN, then subscribe to "messages".
import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { handleIncoming } from "@/lib/conversations";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const token = process.env.WHATSAPP_VERIFY_TOKEN;
  if (
    token &&
    url.searchParams.get("hub.mode") === "subscribe" &&
    url.searchParams.get("hub.verify_token") === token
  ) {
    return new Response(url.searchParams.get("hub.challenge") ?? "", { status: 200 });
  }
  return new Response("Forbidden", { status: 403 });
}

function validSignature(raw: string, header: string | null): boolean {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret) return true; // signature check is optional in local testing
  if (!header?.startsWith("sha256=")) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(raw).digest("hex"));
  const given = Buffer.from(header.slice(7));
  return expected.length === given.length && timingSafeEqual(expected, given);
}

interface WebhookBody {
  entry?: {
    changes?: {
      value?: {
        contacts?: { wa_id: string; profile?: { name?: string } }[];
        messages?: { from: string; type: string; text?: { body: string }; button?: { text: string }; interactive?: { button_reply?: { title: string }; list_reply?: { title: string } } }[];
      };
    }[];
  }[];
}

export async function POST(req: Request) {
  const raw = await req.text();
  if (!validSignature(raw, req.headers.get("x-hub-signature-256"))) {
    return new Response("Invalid signature", { status: 401 });
  }
  const body = JSON.parse(raw) as WebhookBody;
  for (const entry of body.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const value = change.value;
      for (const message of value?.messages ?? []) {
        const text =
          message.text?.body ??
          message.button?.text ??
          message.interactive?.button_reply?.title ??
          message.interactive?.list_reply?.title;
        if (!text) continue; // images, voice notes etc. are not handled by the bot
        const name = value?.contacts?.find((c) => c.wa_id === message.from)?.profile?.name;
        await handleIncoming(message.from, text, name);
      }
    }
  }
  // Always 200 so Meta doesn't retry messages we've already handled.
  return NextResponse.json({ ok: true });
}
