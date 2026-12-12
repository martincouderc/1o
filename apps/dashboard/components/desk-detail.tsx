"use client";

import Link from "next/link";
import { Face } from "@/components/face";
import type { Selection } from "@/components/floor-plan";
import type { CastKey } from "@/lib/cast";
import { ZONE_BLURB } from "@/lib/floor";
import { formatMoney } from "@/lib/format";
import { statusLabel } from "@/lib/order-status";
import type { WorkBadge } from "@/lib/work";

export function DeskDetail({
  selection,
  activity,
  workByCast,
}: {
  selection: Selection;
  activity: { id: string; summary: string; order_id: string | null }[];
  workByCast: Map<CastKey, WorkBadge>;
}) {
  if (!selection) {
    return (
      <aside className="whiteboard flex min-h-0 w-full flex-col rounded-sm p-4 lg:w-[280px] lg:shrink-0">
        <p className="text-[10px] tracking-[0.16em] text-muted uppercase">Desk</p>
        <p className="mt-6 font-[family-name:var(--font-serif)] text-xl text-marker">
          Click a desk
        </p>
        <p className="mt-2 text-sm text-muted">
          Everyone is on the floor. A live label appears when they pick up work and
          clears when they stop or hand it off.
        </p>
      </aside>
    );
  }

  if (selection.kind === "person") {
    const { person, zone } = selection;
    const work = selection.work ?? workByCast.get(person.key as CastKey) ?? null;
    return (
      <aside className="whiteboard flex min-h-0 w-full flex-col overflow-y-auto rounded-sm p-4 lg:w-[280px] lg:shrink-0">
        <p className="text-[10px] tracking-[0.16em] text-muted uppercase">
          {work ? "Live · working" : "Idle"} · {person.title}
        </p>
        <div className="mt-4 flex items-center gap-3">
          <Face person={person} size="xl" />
          <div>
            <p className="font-[family-name:var(--font-serif)] text-xl leading-tight text-marker">
              {person.name}
            </p>
            <p className="text-xs text-muted capitalize">{zone.replaceAll("_", " ")}</p>
          </div>
        </div>
        <section className="mt-5">
          <h3 className="text-[10px] tracking-[0.14em] text-muted uppercase">Right now</h3>
          {work ? (
            <div className="mt-1.5 space-y-1 text-sm">
              <p className="font-medium">{work.label}</p>
              <p className="text-muted">{statusLabel(work.status)}</p>
              <Link
                href={`/orders/${work.orderId}`}
                className="text-marker underline-offset-2 hover:underline"
              >
                Open order
              </Link>
            </div>
          ) : (
            <p className="mt-1.5 text-sm text-muted">
              Not on an order. Label appears the second a bot claims work for them.
            </p>
          )}
        </section>
        <section className="mt-4">
          <h3 className="text-[10px] tracking-[0.14em] text-muted uppercase">Quip</h3>
          <p className="mt-1.5 text-sm italic leading-snug text-muted">&ldquo;{person.quip}&rdquo;</p>
        </section>
      </aside>
    );
  }

  if (selection.kind === "agent") {
    const { agent } = selection;
    const person = agent.face;
    const order = agent.order;
    return (
      <aside className="whiteboard flex min-h-0 w-full flex-col overflow-y-auto rounded-sm p-4 lg:w-[280px] lg:shrink-0">
        <p className="text-[10px] tracking-[0.16em] text-muted uppercase">Bot on the floor</p>
        <div className="mt-4 flex items-center gap-3">
          <Face person={person} size="xl" />
          <div>
            <p className="font-[family-name:var(--font-serif)] text-xl leading-tight text-marker">
              {person?.name ?? agent.name}
            </p>
            <p className="text-xs capitalize text-muted">{agent.status}</p>
          </div>
        </div>
        <section className="mt-5">
          <h3 className="text-[10px] tracking-[0.14em] text-muted uppercase">Working on</h3>
          {order ? (
            <div className="mt-1.5 space-y-1 text-sm">
              <p className="font-medium">{order.client}</p>
              <p className="text-muted">
                {statusLabel(order.status)} · {order.lineCount} lines ·{" "}
                {formatMoney(order.totalCents)}
              </p>
              <Link
                href={`/orders/${order.id}`}
                className="text-marker underline-offset-2 hover:underline"
              >
                Open order
              </Link>
            </div>
          ) : (
            <p className="mt-1.5 text-sm text-muted">Idle — waiting for a new order to take.</p>
          )}
        </section>
        <section className="mt-4">
          <h3 className="text-[10px] tracking-[0.14em] text-muted uppercase">Lately</h3>
          <ul className="mt-1.5 space-y-1 text-xs text-muted">
            {activity.slice(0, 4).map((e) => (
              <li key={e.id} className="border-l-2 border-accent/40 pl-2">
                {e.summary}
              </li>
            ))}
          </ul>
        </section>
      </aside>
    );
  }

  const { order, zone } = selection;
  const related = activity.filter((e) => e.order_id === order.id).slice(0, 4);
  return (
    <aside className="whiteboard flex min-h-0 w-full flex-col overflow-y-auto rounded-sm p-4 lg:w-[280px] lg:shrink-0">
      <p className="text-[10px] tracking-[0.16em] text-muted uppercase">
        {statusLabel(order.status)} · {zone}
      </p>
      <div className="mt-4 flex items-center gap-3">
        <Face person={order.face} size="xl" />
        <div>
          <p className="font-[family-name:var(--font-serif)] text-xl leading-tight text-marker">
            {order.client}
          </p>
          <p className="text-xs text-muted">{order.who}</p>
        </div>
      </div>
      <section className="mt-5">
        <h3 className="text-[10px] tracking-[0.14em] text-muted uppercase">Order</h3>
        <p className="mt-1.5 text-sm">
          {order.lineCount} lines · {formatMoney(order.totalCents)}
        </p>
        <Link
          href={`/orders/${order.id}`}
          className="mt-2 inline-block text-sm text-marker underline-offset-2 hover:underline"
        >
          Open order
        </Link>
      </section>
      <section className="mt-4">
        <h3 className="text-[10px] tracking-[0.14em] text-muted uppercase">Activity</h3>
        <ul className="mt-1.5 space-y-1 text-xs text-muted">
          {(related.length ? related : activity.slice(0, 3)).map((e) => (
            <li key={e.id} className="border-l-2 border-accent/40 pl-2">
              {e.summary}
            </li>
          ))}
        </ul>
      </section>
    </aside>
  );
}
