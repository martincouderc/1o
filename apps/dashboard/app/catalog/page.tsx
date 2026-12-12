"use client";

import { useEffect, useState } from "react";
import { formatMoney } from "@/lib/format";
import { getSupabaseBrowser } from "@/lib/supabase-browser";

type ProductRow = {
  id: string;
  name: string;
  sku: string;
  unit: string;
  unit_price_cents: number;
  inventory: { quantity_on_hand: number } | { quantity_on_hand: number }[] | null;
};

function one<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export default function CatalogPage() {
  const [products, setProducts] = useState<ProductRow[]>([]);

  useEffect(() => {
    async function load() {
      const db = getSupabaseBrowser();
      const { data } = await db
        .from("products")
        .select("id, name, sku, unit, unit_price_cents, inventory(quantity_on_hand)")
        .order("name");
      setProducts((data ?? []) as ProductRow[]);
    }
    void load();
  }, []);

  return (
    <table className="w-full border-y border-line text-left text-sm">
      <thead className="text-[11px] tracking-[0.16em] text-muted uppercase">
        <tr>
          <th className="py-2 font-medium">Paper</th>
          <th className="py-2 font-medium">SKU</th>
          <th className="py-2 font-medium">Unit</th>
          <th className="py-2 text-right font-medium">Stock</th>
          <th className="py-2 text-right font-medium">Price</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {products.map((product) => (
          <tr key={product.id}>
            <td className="py-3">{product.name}</td>
            <td className="py-3 text-muted">{product.sku}</td>
            <td className="py-3">{product.unit}</td>
            <td className="num py-3 text-right">
              {one(product.inventory)?.quantity_on_hand ?? "—"}
            </td>
            <td className="num py-3 text-right">{formatMoney(product.unit_price_cents)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
