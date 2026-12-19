import { prisma } from "@/lib/db";
import { rupees } from "@/lib/format";
import { StockToggle } from "@/components/StockToggle";

export const dynamic = "force-dynamic";

export default async function Catalog() {
  const [products, services] = await Promise.all([
    prisma.product.findMany({ orderBy: [{ category: "asc" }, { price: "asc" }] }),
    prisma.service.findMany({ orderBy: { id: "asc" } }),
  ]);
  return (
    <div className="mx-auto max-w-6xl px-8 py-8">
      <h1 className="glow-text text-3xl font-semibold tracking-tight">Products &amp; services</h1>
      <p className="mt-1 text-sm text-slate-400">What the assistant offers customers. Mark a product out of stock and the bot stops offering it.</p>

      <h2 className="mt-8 font-semibold">Products</h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {products.map((p) => (
          <div key={p.id} className="card flex flex-col p-4">
            <div className="flex h-20 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/10 to-sky-500/10 text-4xl">{p.emoji}</div>
            <p className="mt-3 text-xs uppercase tracking-wide text-slate-500">{p.category}</p>
            <p className="font-medium">{p.name}</p>
            <p className="mt-1 flex-1 text-xs text-slate-400">{p.description}</p>
            <div className="mt-3 flex items-center justify-between">
              <span className="font-semibold">{rupees(p.price)}</span>
              <StockToggle id={p.id} initial={p.inStock} />
            </div>
          </div>
        ))}
      </div>

      <h2 className="mt-10 font-semibold">Salon services</h2>
      <div className="card mt-3 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-white/[0.03] text-left text-xs uppercase text-slate-400">
            <tr>
              <th className="px-5 py-3">Service</th>
              <th className="px-5 py-3">Duration</th>
              <th className="px-5 py-3 text-right">Price</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {services.map((s) => (
              <tr key={s.id}>
                <td className="px-5 py-3 font-medium">{s.name}</td>
                <td className="px-5 py-3 text-slate-400">{s.durationMin} min</td>
                <td className="px-5 py-3 text-right font-medium">{rupees(s.price)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
