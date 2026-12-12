"use client";

import { Face } from "@/components/face";
import { CAST, type CastKey, type CastMember } from "@/lib/cast";
import { HOME_ZONE, ZONES, zoneForStatus, type ZoneId } from "@/lib/floor";
import { formatMoney } from "@/lib/format";
import { statusLabel } from "@/lib/order-status";
import type { WorkBadge } from "@/lib/work";

export type FloorOrder = {
  id: string;
  status: string;
  client: string;
  totalCents: number;
  who: string;
  face: CastMember | null;
  agentId: string | null;
  lineCount: number;
};

export type FloorAgent = {
  id: string;
  name: string;
  status: string;
  face: CastMember | null;
  zone: ZoneId;
  order?: FloorOrder | null;
};

export type Selection =
  | { kind: "person"; key: string; person: CastMember; zone: ZoneId; work?: WorkBadge | null }
  | { kind: "agent"; agent: FloorAgent }
  | { kind: "order"; order: FloorOrder; zone: ZoneId }
  | null;

function desksInZone(zone: ZoneId): CastMember[] {
  return (Object.entries(HOME_ZONE) as [CastKey, ZoneId][])
    .filter(([, z]) => z === zone)
    .map(([key]) => CAST[key]);
}

export function FloorPlan({
  orders,
  workByCast,
  selection,
  onSelect,
}: {
  orders: FloorOrder[];
  agents: FloorAgent[];
  workByCast: Map<CastKey, WorkBadge>;
  selection: Selection;
  onSelect: (next: Selection) => void;
}) {
  const ordersByZone = new Map<ZoneId, FloorOrder[]>();
  for (const z of ZONES) ordersByZone.set(z.id, []);
  for (const order of orders) {
    ordersByZone.get(zoneForStatus(order.status))?.push(order);
  }

  const selectedPersonKey =
    selection?.kind === "person"
      ? selection.key
      : selection?.kind === "agent"
        ? selection.agent.face?.key
        : null;

  const selectedOrderId = selection?.kind === "order" ? selection.order.id : null;

  return (
    <div className="floor-map whiteboard relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-sm p-2 sm:p-3">
      <div className="floor-grid min-h-0 flex-1 gap-2">
        {ZONES.map((zone) => {
          const zoneOrders = ordersByZone.get(zone.id) ?? [];
          const desks = desksInZone(zone.id);

          return (
            <section
              key={zone.id}
              className={`floor-zone flex min-h-0 flex-col ${
                zone.dashed ? "floor-zone-dashed" : ""
              }`}
              style={{ gridArea: zone.area }}
            >
              <header className="mb-1 shrink-0 text-center">
                <h2 className="text-[10px] font-medium tracking-[0.16em] text-muted uppercase">
                  {zone.label}
                </h2>
              </header>

              <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
                <div className="character-row">
                  {desks.map((person) => {
                    const work = workByCast.get(person.key) ?? null;
                    const active = selectedPersonKey === person.key;
                    return (
                      <button
                        key={person.key}
                        type="button"
                        onClick={() =>
                          onSelect({
                            kind: "person",
                            key: person.key,
                            person,
                            zone: zone.id,
                            work,
                          })
                        }
                        className={`character-card ${active ? "character-card-active" : ""} ${
                          work ? "character-card-working" : ""
                        }`}
                      >
                        <span className="relative inline-block">
                          <Face person={person} size="lg" />
                          {work ? (
                            <span className="character-working-badge" title={work.label}>
                              {work.source === "bot" ? "working" : "on it"}
                            </span>
                          ) : null}
                        </span>
                        <span className="character-name">{person.name.split(" ")[0]}</span>
                        {work ? (
                          <span className="character-job" title={work.label}>
                            {work.label}
                          </span>
                        ) : (
                          <span className="character-role">Idle</span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {zoneOrders.length > 0 ? (
                  <div className="flex max-w-full flex-wrap justify-center gap-1.5 px-1">
                    {zoneOrders.map((order) => {
                      const active = selectedOrderId === order.id;
                      return (
                        <button
                          key={order.id}
                          type="button"
                          onClick={() =>
                            onSelect({ kind: "order", order, zone: zone.id })
                          }
                          className={`order-chip ${active ? "desk-chip-active" : ""}`}
                          title={`${order.client} · ${statusLabel(order.status)}`}
                        >
                          <Face person={order.face} size="sm" />
                          <span className="min-w-0 max-w-[5.5rem] truncate">
                            {order.client}
                          </span>
                          <span className="num shrink-0 text-[10px] text-muted">
                            {formatMoney(order.totalCents)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
