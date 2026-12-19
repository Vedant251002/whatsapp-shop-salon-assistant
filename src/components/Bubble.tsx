import { WaText } from "./WaText";

export interface ChatMessage {
  id: number;
  sender: string;
  body: string;
  createdAt: string | Date;
}

function time(d: string | Date) {
  return new Date(d).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
}

/** perspective "staff": customer on the left. perspective "customer": customer on the right, like their phone. */
export function Bubble({ m, perspective }: { m: ChatMessage; perspective: "staff" | "customer" }) {
  if (m.sender === "system") {
    return (
      <div className="my-2 flex justify-center">
        <span className="rounded-full bg-[#182229] px-3 py-1 text-xs italic text-[#8696a0] shadow-sm">{m.body}</span>
      </div>
    );
  }
  const mine = perspective === "customer" ? m.sender === "customer" : m.sender !== "customer";
  const tag = perspective === "staff" && m.sender === "bot" ? "Bot" : perspective === "staff" && m.sender === "staff" ? "Staff" : null;
  return (
    <div className={`my-1 flex ${mine ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[80%] rounded-lg px-3 py-2 text-sm text-[#e9edef] shadow-sm ${
          mine ? (m.sender === "staff" ? "bg-[#4a3b12] ring-1 ring-amber-400/30" : "bg-[#005c4b]") : "bg-[#202c33]"
        }`}
      >
        {tag && (
          <span
            className={`mb-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
              tag === "Bot" ? "bg-violet-500/30 text-violet-200" : "bg-amber-500/30 text-amber-200"
            }`}
          >
            {tag}
          </span>
        )}
        <div>
          <WaText text={m.body} />
        </div>
        <div className="mt-1 text-right text-[10px] text-[#8696a0]">{time(m.createdAt)}</div>
      </div>
    </div>
  );
}
