"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { PageShell } from "@/components/page-shell";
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
        clients: Array.isArray(row.clients) ? row.clients[0] ?? null : row.clients,
        seller: Array.isArray(row.seller) ? row.seller[0] ?? null : row.seller,
        agent: Array.isArray(row.agent) ? row.agent[0] ?? null : row.agent,
        order_items: (row.order_items ?? []).map((item) => ({
          quantity: item.quantity,
          unit_price_cents: item.unit_price_cents,
          products: Array.isArray(item.products)
            ? item.products[0] ?? null
            : item.products,
        })),
      });
      setEvents((eventsRes.data ?? []) as EventRow[]);
    }

    void load();
  }, [params.id]);

  if (error) {
    return (
      <PageShell kicker="Order" title="Missing">
        <Link href="/orders" className="text-sm text-marker hover:underline">
          ← Orders
        </Link>
        <p className="mt-4 text-accent">{error}</p>
      </PageShell>
    );
  }

  if (!order) {
    return (
      <PageShell kicker="Order" title="Loading…">
        <p className="text-muted">Pulling the file…</p>
      </PageShell>
    );
  }

  const total = order.order_items.reduce(
    (sum, item) => sum + item.quantity * item.unit_price_cents,
    0,
  );
  const seller = order.seller
    ? `${order.seller.first_name} ${order.seller.last_name}`
    : "—";

  return (
    <PageShell
      kicker={order.is_demo ? "Showcase" : "Live"}
      title={order.clients?.name ?? "Order"}
      count={statusLabel(order.status)}
      actions={
        <Link href="/orders" className="board-chip hover:border-marker">
          ← Orders
        </Link>
      }
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <p className="text-sm text-muted">
          Sold by {seller} · {formatDate(order.ordered_on)}
          {order.agent?.name ? ` · ${order.agent.name}` : ""}
        </p>
        <p className="num text-2xl font-semibold text-marker">{formatMoney(total)}</p>
      </div>

      <section className="mb-8">
        <h3 className="mb-2 text-[10px] tracking-[0.16em] text-muted uppercase">Line items</h3>
        <ul>
          {order.order_items.map((item, index) => (
            <li key={`${item.products?.sku ?? index}`} className="board-row-card text-sm">
              <span>
                <span className="num font-medium">{item.quantity}</span> {item.products?.unit} ·{" "}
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
        <h3 className="mb-2 text-[10px] tracking-[0.16em] text-muted uppercase">Activity</h3>
        <ul>
          {events.map((event) => (
            <li key={event.id} className="board-row-card">
              <div>
                <p>{event.summary}</p>
                <p className="mt-0.5 text-sm text-muted">
                  {new Date(event.created_at).toLocaleString()}
                  {event.from_status && event.to_status
                    ? ` · ${statusLabel(event.from_status)} → ${statusLabel(event.to_status)}`
                    : ""}
                </p>
              </div>
            </li>
          ))}
          {events.length === 0 ? (
            <li className="py-3 text-muted">No events yet.</li>
          ) : null}
        </ul>
      </section>
    </PageShell>
  );
}
