"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PageShell } from "@/components/page-shell";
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
        .neq("status", "cancelled")
        .order("ordered_on", { ascending: false });
      if (status) query = query.eq("status", status);
      const { data } = await query;
      setOrders((data ?? []) as Row[]);
    }
    void load();
  }, [status]);

  const filters = useMemo(() => ["", ...ORDER_STATUSES.filter((s) => s !== "cancelled")], []);

  return (
    <PageShell
      kicker="Pipeline"
      title="Orders"
      count={`${orders.length}`}
      actions={
        <div className="flex flex-wrap gap-1">
          {filters.map((value) => {
            const active = status === value;
            return (
              <button
                key={value || "all"}
                type="button"
                onClick={() => setStatus(value)}
                className={active ? "board-chip board-chip-active" : "board-chip"}
              >
                {value ? statusLabel(value) : "All"}
              </button>
            );
          })}
        </div>
      }
    >
      {orders.length === 0 ? <p className="text-muted">No orders in this stage.</p> : null}
      {orders.map((order) => {
        const total = (order.order_items ?? []).reduce(
          (sum, item) => sum + item.quantity * item.unit_price_cents,
          0,
        );
        const seller = one(order.seller);
        return (
          <article key={order.id} className="board-row-card">
            <div className="min-w-0">
              <Link
                href={`/orders/${order.id}`}
                className="font-[family-name:var(--font-serif)] text-xl text-marker hover:underline"
              >
                {one(order.clients)?.name ?? "Order"}
              </Link>
              <p className="mt-0.5 text-sm text-muted">
                {seller ? `${seller.first_name} ${seller.last_name}` : "Unassigned"} ·{" "}
                {formatDate(order.ordered_on)}
                {order.is_demo ? " · Showcase" : ""}
              </p>
            </div>
            <div className="text-right">
              <p className="board-status">{statusLabel(order.status)}</p>
              <p className="num text-lg font-semibold">{formatMoney(total)}</p>
            </div>
          </article>
        );
      })}
    </PageShell>
  );
}
