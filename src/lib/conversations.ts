// Everything that happens to a conversation goes through here, whether the
// message came from WhatsApp, the simulator, or a staff member.
import { prisma } from "./db";
import { handleMessage, type BotState } from "./bot";
import { sendWhatsAppText } from "./whatsapp";

export async function handleIncoming(phone: string, text: string, name?: string) {
  const customer = await prisma.customer.upsert({
    where: { phone },
    update: name ? { name } : {},
    create: { phone, name: name ?? null },
  });
  const conversation = await prisma.conversation.upsert({
    where: { customerId: customer.id },
    update: {},
    create: { customerId: customer.id },
  });
  await prisma.message.create({ data: { conversationId: conversation.id, sender: "customer", body: text } });

  if (conversation.mode === "staff") {
    // A person is handling this chat: the bot stays quiet.
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: { needsStaff: true, lastActivityAt: new Date() },
    });
    return [];
  }

  const state = JSON.parse(conversation.state || "{}") as BotState;
  const result = await handleMessage(customer, text, state);

  for (const reply of result.replies) {
    await prisma.message.create({ data: { conversationId: conversation.id, sender: "bot", body: reply } });
    await sendWhatsAppText(phone, reply);
  }
  if (result.handover) {
    await prisma.message.create({
      data: { conversationId: conversation.id, sender: "system", body: "Customer asked for a person. The bot is paused for this chat." },
    });
  }
  await prisma.conversation.update({
    where: { id: conversation.id },
    data: {
      state: JSON.stringify(result.state),
      lastActivityAt: new Date(),
      ...(result.handover ? { mode: "staff", needsStaff: true } : {}),
    },
  });
  return result.replies;
}

export async function staffReply(conversationId: number, text: string, staffName: string) {
  const conversation = await prisma.conversation.findUniqueOrThrow({
    where: { id: conversationId },
    include: { customer: true },
  });
  if (conversation.mode !== "staff") await setMode(conversationId, "staff", staffName);
  await prisma.message.create({ data: { conversationId, sender: "staff", body: text } });
  await prisma.conversation.update({
    where: { id: conversationId },
    data: { needsStaff: false, lastActivityAt: new Date() },
  });
  await sendWhatsAppText(conversation.customer.phone, text);
}

export async function setMode(conversationId: number, mode: "bot" | "staff", staffName: string) {
  await prisma.conversation.update({
    where: { id: conversationId },
    data: {
      mode,
      takenOverBy: mode === "staff" ? staffName : null,
      needsStaff: false,
      state: "{}",
    },
  });
  await prisma.message.create({
    data: {
      conversationId,
      sender: "system",
      body: mode === "staff" ? `${staffName} took over this chat. The bot is paused.` : `${staffName} handed the chat back to the bot.`,
    },
  });
}
