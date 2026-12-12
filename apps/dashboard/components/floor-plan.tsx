"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Face } from "@/components/face";
import { CAST, type CastKey, type CastMember } from "@/lib/cast";
import {
  HOME_ZONE,
  ZONE_SHORT,
  ZONES,
  deskZoneForCast,
  zoneForStatus,
  type OrderFlight,
  type ZoneId,
} from "@/lib/floor";
import { formatMoney, formatOrderNo } from "@/lib/format";
import { statusLabel } from "@/lib/order-status";
import type { WorkBadge } from "@/lib/work";

export type FloorOrderLine = {
  name: string;
  quantity: number;
  unitPriceCents: number;
};

export type FloorOrder = {
  id: string;
  status: string;
  client: string;
  totalCents: number;
  who: string;
  face: CastMember | null;
  agentId: string | null;
  lineCount: number;
  lines: FloorOrderLine[];
  sellerName: string | null;
  packerName: string | null;
  orderedOn: string | null;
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
  | { kind: "order"; order: FloorOrder; zone: ZoneId; atKey?: CastKey }
  | null;

function shortStatus(status: string) {
  const map: Record<string, string> = {
    new: "New",
    taken: "Taken",
    confirmed: "Confirmed",
    packaging: "Packing",
    pending_shipment: "Ship ready",
    sent: "Sent",
    invoiced: "Invoiced",
    paid: "Paid",
  };
  return map[status] ?? statusLabel(status);
}

type Point = { x: number; y: number };

type DrawnFlight = OrderFlight & {
  fromPt: Point;
  toPt: Point;
};

export function FloorPlan({
  orders,
  workByCast,
  selection,
  onSelect,
  movedOrderIds,
  orderFlights,
}: {
  orders: FloorOrder[];
  agents: FloorAgent[];
  workByCast: Map<CastKey, WorkBadge[]>;
  selection: Selection;
  onSelect: (next: Selection) => void;
  movedOrderIds: Set<string>;
  orderFlights: OrderFlight[];
  now: number;
}) {
  const ordersById = new Map(orders.map((o) => [o.id, o]));
  const mapRef = useRef<HTMLDivElement>(null);
  const zoneRefs = useRef<Partial<Record<ZoneId, HTMLElement | null>>>({});
  const [drawn, setDrawn] = useState<DrawnFlight[]>([]);

  const desksByZone = new Map<ZoneId, CastMember[]>();
  for (const z of ZONES) desksByZone.set(z.id, []);
  for (const key of Object.keys(HOME_ZONE) as CastKey[]) {
    desksByZone.get(deskZoneForCast(key))?.push(CAST[key]);
  }

  const assignedIds = new Set<string>();
  for (const list of workByCast.values()) {
    for (const job of list) assignedIds.add(job.orderId);
  }
  const unassignedByZone = new Map<ZoneId, FloorOrder[]>();
  for (const z of ZONES) unassignedByZone.set(z.id, []);
  for (const order of orders) {
    if (assignedIds.has(order.id)) continue;
    unassignedByZone.get(zoneForStatus(order.status))?.push(order);
  }

  const selectedPersonKey =
    selection?.kind === "person"
      ? selection.key
      : selection?.kind === "agent"
        ? selection.agent.face?.key
        : null;
  const selectedOrderId = selection?.kind === "order" ? selection.order.id : null;
  const selectedOrderAt =
    selection?.kind === "order" ? selection.atKey : null;

  const fromZones = new Set(orderFlights.map((f) => f.from));
  const toZones = new Set(orderFlights.map((f) => f.to));

  useLayoutEffect(() => {
    if (!orderFlights.length || !mapRef.current) {
      setDrawn([]);
      return;
    }
    const mapBox = mapRef.current.getBoundingClientRect();
    const next: DrawnFlight[] = [];
    for (const flight of orderFlights) {
      const fromEl = zoneRefs.current[flight.from];
      const toEl = zoneRefs.current[flight.to];
      if (!fromEl || !toEl) continue;
      const fromBox = fromEl.getBoundingClientRect();
      const toBox = toEl.getBoundingClientRect();
      next.push({
        ...flight,
        fromPt: {
          x: fromBox.left + fromBox.width / 2 - mapBox.left,
          y: fromBox.top + fromBox.height / 2 - mapBox.top,
        },
        toPt: {
          x: toBox.left + toBox.width / 2 - mapBox.left,
          y: toBox.top + toBox.height / 2 - mapBox.top,
        },
      });
    }
    setDrawn(next);
  }, [orderFlights]);

  return (
    <div
      ref={mapRef}
      className="floor-map whiteboard relative flex min-h-0 flex-1 flex-col overflow-visible rounded-sm"
    >
      <div className="floor-grid min-h-0 flex-1 overflow-visible">
        {ZONES.map((zone) => {
          const desks = desksByZone.get(zone.id) ?? [];
          const workingHere = desks.filter((p) => (workByCast.get(p.key) ?? []).length > 0).length;

          return (
            <section
              key={zone.id}
              ref={(el) => {
                zoneRefs.current[zone.id] = el;
              }}
              className={`floor-zone flex min-h-0 flex-col ${
                zone.dashed ? "floor-zone-dashed" : ""
              } ${workingHere > 0 ? "floor-zone-hot" : ""} ${
                fromZones.has(zone.id) ? "floor-zone-from" : ""
              } ${toZones.has(zone.id) ? "floor-zone-to" : ""}`}
              style={{ gridArea: zone.area }}
            >
              <header className="mb-0.5 shrink-0 text-center leading-none">
                <h2 className="text-[9px] font-medium tracking-[0.14em] text-muted uppercase">
                  {zone.label}
                  {workingHere > 0 ? (
                    <span className="num ml-1 text-marker">{workingHere}</span>
                  ) : null}
                </h2>
              </header>

              {zone.id === "michaels" ? (
                <p className="floor-zone-empty">Michael’s desk is in Conference for confirmations.</p>
              ) : null}

              <div className="character-row">
                {desks.map((person) => {
                  const jobs = workByCast.get(person.key) ?? [];
                  const primary = jobs[0] ?? null;
                  const underOrders = jobs
                    .map((j) => ordersById.get(j.orderId))
                    .filter((o): o is FloorOrder => Boolean(o));
                  const shownOrders = underOrders.slice(0, 4);
                  const extraCount = Math.max(0, underOrders.length - shownOrders.length);
                  const chipOpenHere =
                    selectedOrderAt === person.key &&
                    underOrders.some((o) => o.id === selectedOrderId);
                  const speaking =
                    person.key === "michael" &&
                    (chipOpenHere ||
                      underOrders.some((o) => movedOrderIds.has(o.id)));
                  const active =
                    selectedPersonKey === person.key || chipOpenHere;
                  return (
                    <div
                      key={`${zone.id}-${person.key}`}
                      className={`character-stack ${primary ? "character-stack-working" : "character-stack-idle"} ${
                        active ? "character-stack-active" : ""
                      } ${speaking ? "character-stack-speaking" : ""}`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          onSelect({
                            kind: "person",
                            key: person.key,
                            person,
                            zone: zone.id,
                            work: primary,
                          })
                        }
                        className="character-face-btn"
                        title={person.name}
                      >
                        <span className="relative inline-block">
                          {speaking ? (
                            <span className="talk-bubble" title={person.quip}>
                              {person.quip}
                            </span>
                          ) : null}
                          <Face person={person} size="lg" />
                          {primary ? (
                            <span
                              className="character-working-badge"
                              title={primary.label}
                            >
                              Working
                            </span>
                          ) : null}
                        </span>
                      </button>

                      <div className="order-num-row">
                        {shownOrders.map((order) => {
                          const moved = movedOrderIds.has(order.id);
                          const open =
                            selectedOrderId === order.id &&
                            selectedOrderAt === person.key;
                          const no = formatOrderNo(order.id);
                          return (
                            <button
                              key={order.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelect(
                                  open
                                    ? {
                                        kind: "person",
                                        key: person.key,
                                        person,
                                        zone: zone.id,
                                        work: primary,
                                      }
                                    : {
                                        kind: "order",
                                        order,
                                        zone: zone.id,
                                        atKey: person.key,
                                      },
                                );
                              }}
                              className={`order-num ${open ? "order-num-open desk-chip-active" : ""} ${
                                moved ? "order-chip-moved" : ""
                              }`}
                              style={{
                                viewTransitionName: `order-${order.id}-${person.key}`,
                              }}
                              title={`#${no} · ${order.client} · ${statusLabel(order.status)}`}
                              aria-expanded={open}
                            >
                              {open ? (
                                <span className="order-chip-body">
                                  <span className="order-chip-client">
                                    #{no} · {order.client}
                                  </span>
                                  <span className="order-chip-meta">
                                    <span className="order-chip-status">
                                      {shortStatus(order.status)}
                                    </span>
                                    <span aria-hidden>·</span>
                                    <span className="num">
                                      {formatMoney(order.totalCents)}
                                    </span>
                                  </span>
                                </span>
                              ) : (
                                <span className="num order-num-value">#{no}</span>
                              )}
                            </button>
                          );
                        })}
                        {extraCount > 0 ? (
                          <span className="order-chip-more">+{extraCount}</span>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>

              {(unassignedByZone.get(zone.id) ?? []).length > 0 ? (
                <div className="order-num-row mt-1">
                  {(unassignedByZone.get(zone.id) ?? []).slice(0, 6).map((order) => {
                    const open = selectedOrderId === order.id && !selectedOrderAt;
                    const no = formatOrderNo(order.id);
                    return (
                      <button
                        key={`open-${order.id}`}
                        type="button"
                        onClick={() =>
                          onSelect(
                            open
                              ? null
                              : {
                                  kind: "order",
                                  order,
                                  zone: zone.id,
                                },
                          )
                        }
                        className={`order-num ${open ? "order-num-open desk-chip-active" : ""} ${
                          movedOrderIds.has(order.id) ? "order-chip-moved" : ""
                        }`}
                        title={`Unassigned · #${no} · ${order.client}`}
                      >
                        {open ? (
                          <span className="order-chip-body">
                            <span className="order-chip-client">
                              #{no} · {order.client}
                            </span>
                            <span className="order-chip-meta">
                              <span className="order-chip-status">
                                {shortStatus(order.status)}
                              </span>
                            </span>
                          </span>
                        ) : (
                          <span className="num order-num-value">#{no}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </section>
          );
        })}
      </div>

      {drawn.length > 0 ? (
        <div className="floor-flight-layer" aria-hidden>
          <svg className="floor-flight-svg">
            {drawn.map((flight) => {
              const midX = (flight.fromPt.x + flight.toPt.x) / 2;
              const midY = (flight.fromPt.y + flight.toPt.y) / 2 - 28;
              const same = flight.from === flight.to;
              const d = same
                ? `M ${flight.fromPt.x} ${flight.fromPt.y} q 36 -42 0 -70 q -36 -28 0 70`
                : `M ${flight.fromPt.x} ${flight.fromPt.y} Q ${midX} ${midY} ${flight.toPt.x} ${flight.toPt.y}`;
              return (
                <path
                  key={`path-${flight.key}`}
                  className="floor-flight-path"
                  d={d}
                  pathLength={1}
                />
              );
            })}
          </svg>
          {drawn.map((flight) => {
            const same = flight.from === flight.to;
            const midX = (flight.fromPt.x + flight.toPt.x) / 2;
            const midY = (flight.fromPt.y + flight.toPt.y) / 2 - 28;
            const route = same
              ? `${shortStatus(flight.fromStatus)} → ${shortStatus(flight.toStatus)}`
              : `${ZONE_SHORT[flight.from]} → ${ZONE_SHORT[flight.to]}`;
            return (
              <div key={flight.key} className="floor-flight">
                {!same ? (
                  <>
                    <span
                      className="floor-flight-dot floor-flight-dot-from"
                      style={{ left: flight.fromPt.x, top: flight.fromPt.y }}
                    />
                    <span
                      className="floor-flight-dot floor-flight-dot-to"
                      style={{ left: flight.toPt.x, top: flight.toPt.y }}
                    />
                    <span
                      className="floor-flight-packet"
                      style={
                        {
                          "--flight-x0": `${flight.fromPt.x}px`,
                          "--flight-y0": `${flight.fromPt.y}px`,
                          "--flight-x1": `${midX}px`,
                          "--flight-y1": `${midY}px`,
                          "--flight-x2": `${flight.toPt.x}px`,
                          "--flight-y2": `${flight.toPt.y}px`,
                        } as CSSProperties
                      }
                    >
                      #{flight.no}
                    </span>
                  </>
                ) : (
                  <span
                    className="floor-flight-packet floor-flight-packet-local"
                    style={{ left: flight.toPt.x, top: flight.toPt.y }}
                  >
                    #{flight.no}
                  </span>
                )}
                <span
                  className="floor-flight-caption"
                  style={{
                    left: same ? flight.toPt.x : midX,
                    top: same ? flight.toPt.y - 54 : midY - 18,
                  }}
                >
                  <strong>#{flight.no}</strong> {route}
                </span>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
