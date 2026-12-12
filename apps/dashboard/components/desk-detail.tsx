"use client";

import Link from "next/link";
import { Face } from "@/components/face";
import type { Selection } from "@/components/floor-plan";
import { CAST, type CastKey } from "@/lib/cast";
import { ZONE_SHORT, deskZoneForCast } from "@/lib/floor";
import { formatDate, formatDuration, formatMoney, formatOrderNo } from "@/lib/format";
import { statusLabel } from "@/lib/order-status";
import type { WorkBadge } from "@/lib/work";

export function DeskDetail({
  selection,
  activity,
  workByCast,
  workLists,
  now,
}: {
  selection: Selection;
  activity: { id: string; summary: string; order_id: string | null }[];
  workByCast: Map<CastKey, WorkBadge>;
  workLists: Map<CastKey, WorkBadge[]>;
  now: number;
}) {
  if (!selection) {
    return (
      <aside className="whiteboard flex min-h-0 w-full flex-col rounded-sm p-3 lg:w-[220px] lg:shrink-0 xl:w-[240px]">
        <p className="text-[10px] tracking-[0.16em] text-muted uppercase">Desk</p>
        <p className="mt-4 font-[family-name:var(--font-serif)] text-lg text-marker">
          Click a desk
        </p>
        <p className="mt-2 text-xs text-muted">
          Live uses real seller, packer, and bot fields from the database — nothing invented.
        </p>
      </aside>
    );
  }

  if (selection.kind === "person") {
    const { person } = selection;
    const key = person.key as CastKey;
    const jobs = workLists.get(key) ?? [];
    const work = selection.work ?? workByCast.get(key) ?? jobs[0] ?? null;
    const zone = deskZoneForCast(key);
    return (
      <aside className="whiteboard flex min-h-0 w-full flex-col overflow-y-auto rounded-sm p-3 lg:w-[220px] lg:shrink-0 xl:w-[240px]">
        <p className="text-[10px] tracking-[0.16em] text-muted uppercase">
          {work ? "Live · working" : "Idle"} · {person.title}
        </p>
        <div className="mt-3 flex items-center gap-2">
          <Face person={person} size="xl" />
          <div>
            <p className="font-[family-name:var(--font-serif)] text-xl leading-tight text-marker">
              {person.name}
            </p>
            <p className="text-xs text-muted">{ZONE_SHORT[zone]}</p>
          </div>
        </div>
        <section className="mt-5">
          <h3 className="text-[10px] tracking-[0.14em] text-muted uppercase">Right now</h3>
          {jobs.length > 0 ? (
            <ul className="mt-1.5 space-y-2 text-sm">
              {jobs.map((job) => (
                <li key={job.orderId} className="space-y-0.5">
                  <p className="font-medium">
                    #{formatOrderNo(job.orderId)} · {job.client}
                  </p>
                  <p className="text-muted">{statusLabel(job.status)}</p>
                  <p className="num text-accent">
                    Working {formatDuration(now - job.startedAt)}
                  </p>
                  <Link
                    href={`/orders/${job.orderId}`}
                    className="text-marker underline-offset-2 hover:underline"
                  >
                    Open order
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1.5 text-sm text-muted">
              No DB-assigned work on this desk right now.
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
      <aside className="whiteboard flex min-h-0 w-full flex-col overflow-y-auto rounded-sm p-3 lg:w-[220px] lg:shrink-0 xl:w-[240px]">
        <p className="text-[10px] tracking-[0.16em] text-muted uppercase">Bot on the floor</p>
        <div className="mt-3 flex items-center gap-2">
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
              <p className="font-medium">
                #{formatOrderNo(order.id)} · {order.client}
              </p>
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
            <p className="mt-1.5 text-sm text-muted">Idle — no current_agent order.</p>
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

  const { order, atKey } = selection;
  const deskPerson = atKey ? CAST[atKey] : order.face;
  const deskZone = atKey ? deskZoneForCast(atKey) : null;
  const related = activity.filter((e) => e.order_id === order.id).slice(0, 6);
  return (
    <aside className="whiteboard flex min-h-0 w-full flex-col overflow-y-auto rounded-sm p-3 lg:w-[220px] lg:shrink-0 xl:w-[240px]">
      <p className="text-[10px] tracking-[0.16em] text-muted uppercase">
        {statusLabel(order.status)}
        {deskZone ? ` · ${ZONE_SHORT[deskZone]}` : ""}
      </p>
      <div className="mt-3 flex items-center gap-2">
        <Face person={deskPerson} size="xl" />
        <div>
          <p className="font-[family-name:var(--font-serif)] text-xl leading-tight text-marker">
            {deskPerson?.name ?? order.who}
          </p>
          <p className="text-xs text-muted">
            {atKey ? "Desk for this chip" : "Unassigned on floor"}
          </p>
        </div>
      </div>

      <section className="mt-5">
        <h3 className="text-[10px] tracking-[0.14em] text-muted uppercase">
          Order #{formatOrderNo(order.id)}
        </h3>
        <p className="mt-1.5 text-sm font-medium">{order.client}</p>
        <p className="mt-1 text-sm text-muted">
          {formatMoney(order.totalCents)}
          {order.orderedOn ? ` · ${formatDate(order.orderedOn)}` : null}
        </p>
        <dl className="mt-2 space-y-1 text-xs">
          <div className="flex justify-between gap-2">
            <dt className="text-muted">Status</dt>
            <dd className="font-medium">{statusLabel(order.status)}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-muted">Seller</dt>
            <dd className="text-right">{order.sellerName ?? "—"}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-muted">Packer</dt>
            <dd className="text-right">{order.packerName ?? "—"}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-muted">Owner field</dt>
            <dd className="text-right">{order.who}</dd>
          </div>
        </dl>
        <Link
          href={`/orders/${order.id}`}
          className="mt-2 inline-block text-sm text-marker underline-offset-2 hover:underline"
        >
          Open order
        </Link>
      </section>

      <section className="mt-4">
        <h3 className="text-[10px] tracking-[0.14em] text-muted uppercase">
          Lines ({order.lineCount})
        </h3>
        {order.lines.length > 0 ? (
          <ul className="mt-1.5 space-y-1.5 text-xs">
            {order.lines.map((line, i) => (
              <li
                key={`${line.name}-${i}`}
                className="flex items-start justify-between gap-2 border-l-2 border-accent/40 pl-2"
              >
                <span>
                  <span className="font-medium">{line.quantity}×</span> {line.name}
                </span>
                <span className="num shrink-0 text-muted">
                  {formatMoney(line.quantity * line.unitPriceCents)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1.5 text-xs text-muted">No line items on this order.</p>
        )}
      </section>

      <section className="mt-4">
        <h3 className="text-[10px] tracking-[0.14em] text-muted uppercase">Activity</h3>
        {related.length > 0 ? (
          <ul className="mt-1.5 space-y-1 text-xs text-muted">
            {related.map((e) => (
              <li key={e.id} className="border-l-2 border-accent/40 pl-2">
                {e.summary}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1.5 text-xs text-muted">No recent activity for this order.</p>
        )}
      </section>
    </aside>
  );
}
