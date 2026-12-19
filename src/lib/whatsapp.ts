// WhatsApp Cloud API (Meta) client. Set WHATSAPP_ACCESS_TOKEN and
// WHATSAPP_PHONE_NUMBER_ID to send real messages; otherwise messages are only
// stored, which is how the built-in simulator and the demo work.
export function whatsappConfigured(): boolean {
  return Boolean(process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
}

export async function sendWhatsAppText(to: string, body: string): Promise<void> {
  if (!whatsappConfigured()) return;
  const version = process.env.WHATSAPP_API_VERSION ?? "v21.0";
  const res = await fetch(`https://graph.facebook.com/${version}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body, preview_url: true } }),
  });
  if (!res.ok) {
    console.error("WhatsApp send failed", res.status, await res.text());
  }
}
