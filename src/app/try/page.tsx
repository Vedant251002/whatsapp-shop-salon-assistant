import { Phone } from "@/components/Phone";

export default function TryPage() {
  return (
    <div className="mx-auto max-w-6xl px-8 py-8">
      <h1 className="glow-text text-3xl font-semibold tracking-tight">Try it as a customer</h1>
      <p className="mb-6 mt-1 text-sm text-slate-400">No WhatsApp number needed to see how the assistant answers.</p>
      <Phone />
    </div>
  );
}
