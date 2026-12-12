"use client";

import { useEffect, useState } from "react";
import { PageShell } from "@/components/page-shell";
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
    <PageShell kicker="Warehouse" title="Catalog" count={`${products.length}`}>
      <table className="board-table">
        <thead>
          <tr>
            <th>Paper</th>
            <th>SKU</th>
            <th>Unit</th>
            <th className="text-right">Stock</th>
            <th className="text-right">Price</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr key={product.id}>
              <td className="font-medium">{product.name}</td>
              <td className="text-muted">{product.sku}</td>
              <td>{product.unit}</td>
              <td className="num text-right">
                {one(product.inventory)?.quantity_on_hand ?? "—"}
              </td>
              <td className="num text-right font-medium">
                {formatMoney(product.unit_price_cents)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </PageShell>
  );
}
