import { Phone } from "@/components/Phone";

export default function TryPage() {
  return (
    <div className="mx-auto max-w-6xl px-8 py-8">
      <h1 className="text-2xl font-semibold">Try it as a customer</h1>
      <p className="mb-6 mt-1 text-sm text-slate-500">No WhatsApp number needed to see how the assistant answers.</p>
      <Phone />
    </div>
  );
}
