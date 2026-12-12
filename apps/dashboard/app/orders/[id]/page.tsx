"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { formatDate, formatMoney } from "@/lib/format";
import { statusLabel } from "@/lib/order-status";
import { getSupabaseBrowser } from "@/lib/supabase-browser";

type Detail = {
  id: string;
  status: string;
  ordered_on: string;
  is_demo: boolean;
  current_agent_id: string | null;
  clients: { name: string } | null;
  seller: { first_name: string; last_name: string } | null;
  agent: { name: string } | null;
  order_items: {
    quantity: number;
    unit_price_cents: number;
    products: { name: string; sku: string; unit: string } | null;
  }[];
};

type EventRow = {
  id: string;
  summary: string;
  created_at: string;
  from_status: string | null;
  to_status: string | null;
};

function one<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const [order, setOrder] = useState<Detail | null>(null);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const id = params.id;
    if (!id) return;

    async function load() {
      const db = getSupabaseBrowser();
      const [orderRes, eventsRes] = await Promise.all([
        db
          .from("orders")
          .select(
            "id, status, ordered_on, is_demo, current_agent_id, clients(name), seller:employees!sold_by(first_name, last_name), agent:agents!current_agent_id(name), order_items(quantity, unit_price_cents, products(name, sku, unit))",
          )
          .eq("id", id)
          .maybeSingle(),
        db
          .from("activity_events")
          .select("id, summary, created_at, from_status, to_status")
          .eq("order_id", id)
          .order("created_at", { ascending: false }),
      ]);

      if (orderRes.error) {
        setError(orderRes.error.message);
        return;
      }
      if (!orderRes.data) {
        setError("Order not found");
        return;
      }

      const row = orderRes.data;
      setOrder({
        id: row.id,
        status: row.status,
        ordered_on: row.ordered_on,
        is_demo: row.is_demo,
        current_agent_id: row.current_agent_id,
        clients: one(row.clients),
        seller: one(row.seller),
        agent: one(row.agent),
        order_items: (row.order_items ?? []).map((item) => ({
          quantity: item.quantity,
          unit_price_cents: item.unit_price_cents,
          products: one(item.products),
        })),
      });
      setEvents((eventsRes.data ?? []) as EventRow[]);
      setError(null);
    }

    void load();
  }, [params.id]);

  if (error) {
    return (
      <div className="space-y-4">
        <Link href="/" className="text-sm text-pine">
          ← Pipeline
        </Link>
        <p className="text-rust">{error}</p>
      </div>
    );
  }

  if (!order) {
    return <p className="text-muted">Loading…</p>;
  }

  const total = order.order_items.reduce(
    (sum, item) => sum + item.quantity * item.unit_price_cents,
    0,
  );
  const seller = order.seller
    ? `${order.seller.first_name} ${order.seller.last_name}`
    : "—";

  return (
    <div className="space-y-8">
      <Link href="/" className="text-sm text-pine">
        ← Pipeline
      </Link>

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] tracking-[0.16em] text-muted uppercase">
            {order.is_demo ? "Showcase order" : "Live order"}
          </p>
          <h2 className="text-3xl tracking-tight">{order.clients?.name ?? "Order"}</h2>
          <p className="mt-1 text-muted">
            Sold by {seller} · {formatDate(order.ordered_on)}
          </p>
        </div>
        <div className="text-right">
          <p className="text-pine">{statusLabel(order.status)}</p>
          <p className="text-sm text-muted">{order.agent?.name ?? "Unassigned"}</p>
          <p className="num mt-1 text-2xl">{formatMoney(total)}</p>
        </div>
      </header>

      <section>
        <h3 className="mb-3 text-[11px] tracking-[0.16em] text-muted uppercase">Line items</h3>
        <ul className="divide-y divide-line border-y border-line">
          {order.order_items.map((item, index) => (
            <li key={`${item.products?.sku ?? index}`} className="flex justify-between gap-4 py-3 text-sm">
              <span>
                <span className="num">{item.quantity}</span> {item.products?.unit} ·{" "}
                {item.products?.name}
              </span>
              <span className="num text-muted">
                {formatMoney(item.quantity * item.unit_price_cents)}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3 className="mb-3 text-[11px] tracking-[0.16em] text-muted uppercase">Activity</h3>
        <ul className="divide-y divide-line border-y border-line">
          {events.map((event) => (
            <li key={event.id} className="py-3">
              <p>{event.summary}</p>
              <p className="text-sm text-muted">
                {new Date(event.created_at).toLocaleString()}
                {event.from_status && event.to_status
                  ? ` · ${statusLabel(event.from_status)} → ${statusLabel(event.to_status)}`
                  : ""}
              </p>
            </li>
          ))}
          {events.length === 0 ? <li className="py-3 text-muted">No events yet.</li> : null}
        </ul>
      </section>
    </div>
  );
}
