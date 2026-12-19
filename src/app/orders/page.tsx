import { prisma } from "@/lib/db";
import { formatPhone, rupees } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Orders() {
  const orders = await prisma.order.findMany({
    include: { customer: true, items: { include: { product: true } } },
    orderBy: { id: "desc" },
  });
  return (
    <div className="mx-auto max-w-5xl px-8 py-8">
      <h1 className="glow-text text-3xl font-semibold tracking-tight">Orders</h1>
      <p className="mt-1 text-sm text-slate-400">Products customers asked us to keep aside on WhatsApp. They pay when they collect.</p>
      <div className="card mt-6 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-white/[0.03] text-left text-xs uppercase text-slate-400">
            <tr>
              <th className="px-5 py-3">Order</th>
              <th className="px-5 py-3">Customer</th>
              <th className="px-5 py-3">Items</th>
              <th className="px-5 py-3 text-right">Total</th>
              <th className="px-5 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {orders.map((o) => (
              <tr key={o.id}>
                <td className="px-5 py-3 font-medium">#{o.id}</td>
                <td className="px-5 py-3">
                  {o.customer.name}
                  <p className="text-xs text-slate-400">{formatPhone(o.customer.phone)}</p>
                </td>
                <td className="px-5 py-3">{o.items.map((i) => `${i.product.emoji} ${i.product.name}`).join(", ")}</td>
                <td className="px-5 py-3 text-right font-medium">{rupees(o.total)}</td>
                <td className="px-5 py-3">
                  <span className="rounded-full bg-sky-500/10 px-2 py-0.5 text-xs font-medium text-sky-300">
                    {o.status === "new" ? "Keep aside" : o.status}
                  </span>
                </td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-slate-400">
                  No orders yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
