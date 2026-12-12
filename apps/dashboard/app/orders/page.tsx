"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { formatDate, formatMoney, statusLabel } from "@/lib/format";
import { ORDER_STATUSES } from "@/lib/order-status";
import { getSupabaseBrowser } from "@/lib/supabase-browser";

type Row = {
  id: string;
  status: string;
  ordered_on: string;
  is_demo: boolean;
  clients: { name: string } | { name: string }[] | null;
  seller: { first_name: string; last_name: string } | { first_name: string; last_name: string }[] | null;
  order_items: { quantity: number; unit_price_cents: number }[] | null;
};

function one<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export default function OrdersPage() {
  const [status, setStatus] = useState("");
  const [orders, setOrders] = useState<Row[]>([]);

  useEffect(() => {
    async function load() {
      const db = getSupabaseBrowser();
      let query = db
        .from("orders")
        .select(
          "id, status, ordered_on, is_demo, clients(name), seller:employees!sold_by(first_name, last_name), order_items(quantity, unit_price_cents)",
        )
        .order("ordered_on", { ascending: false });
      if (status) query = query.eq("status", status);
      const { data } = await query;
      setOrders((data ?? []) as Row[]);
    }
    void load();
  }, [status]);

  const filters = useMemo(() => ["", ...ORDER_STATUSES], []);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-2">
        {filters.map((value) => {
          const active = status === value;
          return (
            <button
              key={value || "all"}
              type="button"
              onClick={() => setStatus(value)}
              className={
                active
                  ? "bg-pine px-3 py-1.5 text-sm text-sheet"
                  : "border border-line bg-sheet px-3 py-1.5 text-sm text-ink"
              }
            >
              {value ? statusLabel(value) : "All"}
            </button>
          );
        })}
      </div>

      <div className="space-y-8">
        {orders.length === 0 ? <p className="text-muted">No orders.</p> : null}
        {orders.map((order) => {
          const total = (order.order_items ?? []).reduce(
            (sum, item) => sum + item.quantity * item.unit_price_cents,
            0,
          );
          const seller = one(order.seller);
          return (
            <article key={order.id} className="border-t border-line pt-4">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <div>
                  <Link href={`/orders/${order.id}`} className="text-xl hover:text-pine">
                    {one(order.clients)?.name ?? "Order"}
                  </Link>
                  <p className="text-sm text-muted">
                    {seller ? `${seller.first_name} ${seller.last_name}` : "—"} ·{" "}
                    {formatDate(order.ordered_on)}
                    {order.is_demo ? " · Demo" : ""}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-pine">{statusLabel(order.status)}</p>
                  <p className="num text-lg">{formatMoney(total)}</p>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
