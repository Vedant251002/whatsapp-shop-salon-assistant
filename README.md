# WhatsApp Shop & Salon Assistant

**Your shop's WhatsApp, answered in seconds: customers see products, book appointments and get timings by themselves, and your team steps in whenever a person is needed.**

![A customer books a facial on WhatsApp](docs/screenshots/02-booking-on-whatsapp.png)

## In plain English

Salons, clinics and small shops get the same WhatsApp messages all day: "What are your timings?", "Do you have this in stock?", "Can I book for tomorrow?". Answering each one by hand takes hours, and messages that arrive after closing wait until morning.

This assistant replies on the business's WhatsApp number, day and night:

- **Shows products and prices.** Customers browse by category or just ask, for example "Do you have sunscreen?", and can ask the shop to keep an item aside for pickup.
- **Books appointments.** It offers only times that are really free, with a staff member who does that service, and customers can check or cancel their booking themselves.
- **Answers common questions** such as opening hours and location.
- **Hands over to a person.** When a customer asks for someone, the bot stops replying in that chat and the team answers from a simple inbox. One click hands the chat back to the bot.

The owner sees everything on one screen: who is waiting for a reply, today's appointments by staff member, and products kept aside.

**Who it is for:** salons, spas, clinics, boutiques, pharmacies and any small business that takes orders or bookings on WhatsApp.

## See it in action

The customer books, shops and asks for a person on WhatsApp; the team replies from the inbox:

![Customer and staff, side by side](docs/screenshots/demo.gif)

| Team inbox with hand-over | Appointments by staff member |
|---|---|
| ![Inbox](docs/screenshots/04-inbox-takeover.png) | ![Appointments](docs/screenshots/05-appointments.png) |

| Overview | Products and services |
|---|---|
| ![Overview](docs/screenshots/01-overview.png) | ![Catalog](docs/screenshots/06-catalog.png) |

The screenshots use demo data for a fictional salon and beauty store.

---

## For developers

### Run it locally (no WhatsApp account needed)

```bash
npm install
cp .env.example .env
npm run db:push        # creates the SQLite database
npm run db:seed        # demo salon, staff, products and a few chats
npm run dev            # http://localhost:3000
```

Open **Try it as a customer** to chat with the assistant from a phone-style screen. It runs through exactly the same code as real WhatsApp messages, so you can watch the chat appear in the **Inbox** and take it over.

### Connect a real WhatsApp number

The app uses the official [WhatsApp Cloud API](https://developers.facebook.com/docs/whatsapp/cloud-api) from Meta.

1. Create a Meta app with the WhatsApp product and note the **phone number ID** and an **access token**.
2. Set `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN` (any random string) and `WHATSAPP_APP_SECRET` in `.env`.
3. In the Meta dashboard, set the webhook URL to `https://<your-domain>/api/whatsapp/webhook` with the same verify token, and subscribe to `messages`.

Incoming messages are checked against the app secret signature, answered by the bot, and replies are sent back through the Cloud API. Staff replies from the inbox go out the same way.

### Optional AI answers

The bot handles products, bookings, timings and hand-over with fixed rules, so it never invents prices or slots. For other questions you can add any OpenAI-compatible model (`AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`). It is told to answer only from the shop's own details and to offer the team otherwise. Without a key, the bot shows its menu instead.

### How it works

| Part | Where |
|---|---|
| Conversation rules (menu, products, booking, cancel, hand-over) | `src/lib/bot.ts` |
| Free time slots per service and staff skills | `src/lib/slots.ts` |
| Every incoming and outgoing message, bot pause and resume | `src/lib/conversations.ts` |
| WhatsApp webhook and sending | `src/app/api/whatsapp/webhook/route.ts`, `src/lib/whatsapp.ts` |
| Dashboard pages | `src/app/` (Next.js App Router) |
| Data model | `prisma/schema.prisma` (SQLite; switch the provider to PostgreSQL for production) |

Set `DASHBOARD_PASSWORD` to protect the dashboard before putting it online. The webhook stays reachable for Meta and verifies its signature.

The hand-over idea comes from [Chatbridge](https://github.com/Vedant251002/Chatbridge), which adds answers grounded in a business's own documents.

### Tests

```bash
npm test
```

Runs the real bot against a fresh test database: booking with the right staff, no double booking, cancelling, product search, and pausing the bot during a hand-over.

### Tech

Next.js 14, TypeScript, Tailwind CSS (dark glass design), Prisma with SQLite, Vitest.
