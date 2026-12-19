// Optional AI fallback for questions the menu doesn't cover. Works with any
// OpenAI-compatible chat API (OpenAI, Groq, xAI Grok, a local model...).
// Without AI_API_KEY it returns null and the bot shows its menu instead.
import { prisma } from "./db";
import { rupees } from "./format";

export async function askAi(question: string): Promise<string | null> {
  const key = process.env.AI_API_KEY;
  if (!key) return null;
  const baseUrl = process.env.AI_BASE_URL ?? "https://api.openai.com/v1";
  const model = process.env.AI_MODEL ?? "gpt-4o-mini";

  const [business, products, services] = await Promise.all([
    prisma.business.findUniqueOrThrow({ where: { id: 1 } }),
    prisma.product.findMany({ where: { inStock: true } }),
    prisma.service.findMany(),
  ]);
  const facts = [
    `Business: ${business.name}. ${business.tagline}. Address: ${business.address}. Open ${business.openHour}:00 to ${business.closeHour}:00.`,
    `Services: ${services.map((s) => `${s.name} ${rupees(s.price)} (${s.durationMin} min)`).join("; ")}.`,
    `Products: ${products.map((p) => `${p.name} ${rupees(p.price)}`).join("; ")}.`,
  ].join("\n");

  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: 200,
        messages: [
          {
            role: "system",
            content:
              "You are the WhatsApp assistant of a small business. Answer in 1 to 3 short, friendly sentences using ONLY the facts below. " +
              "If the facts don't answer the question, say you'll pass it to the team and suggest replying 5. Never invent prices or offers.\n\n" +
              facts,
          },
          { role: "user", content: question },
        ],
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    return data.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  }
}
