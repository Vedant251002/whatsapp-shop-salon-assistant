"use client";

import { useState } from "react";

export function StockToggle({ id, initial }: { id: number; initial: boolean }) {
  const [inStock, setInStock] = useState(initial);
  async function toggle() {
    const next = !inStock;
    setInStock(next);
    const res = await fetch(`/api/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ inStock: next }),
    });
    if (!res.ok) setInStock(!next);
  }
  return (
    <button
      onClick={toggle}
      className={`rounded-full px-3 py-1 text-xs font-medium ${inStock ? "bg-emerald-500/10 text-emerald-300" : "bg-white/[0.06] text-slate-400"}`}
    >
      {inStock ? "In stock" : "Out of stock"}
    </button>
  );
}
