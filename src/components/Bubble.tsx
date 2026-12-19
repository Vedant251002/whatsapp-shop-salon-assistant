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
        <span className="rounded-full bg-white/80 px-3 py-1 text-xs italic text-slate-600 shadow-sm">{m.body}</span>
      </div>
    );
  }
  const mine = perspective === "customer" ? m.sender === "customer" : m.sender !== "customer";
  const tag = perspective === "staff" && m.sender === "bot" ? "Bot" : perspective === "staff" && m.sender === "staff" ? "Staff" : null;
  return (
    <div className={`my-1 flex ${mine ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[80%] rounded-lg px-3 py-2 text-sm shadow-sm ${
          mine ? (m.sender === "staff" ? "bg-amber-100" : "bg-[#d9fdd3]") : "bg-white"
        }`}
      >
        {tag && (
          <span
            className={`mb-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
              tag === "Bot" ? "bg-violet-100 text-violet-700" : "bg-amber-200 text-amber-800"
            }`}
          >
            {tag}
          </span>
        )}
        <div>
          <WaText text={m.body} />
        </div>
        <div className="mt-1 text-right text-[10px] text-slate-500">{time(m.createdAt)}</div>
      </div>
    </div>
  );
}
