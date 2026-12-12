import { CAST, castForPerson, type CastKey, type CastMember } from "@/lib/cast";
import { statusLabel } from "@/lib/order-status";

export type WorkOrder = {
  id: string;
  status: string;
  client: string;
  agentId: string | null;
  agentName: string | null;
  sellerName: string | null;
  packerName: string | null;
};

export type WorkBadge = {
  castKey: CastKey;
  person: CastMember;
  orderId: string;
  client: string;
  status: string;
  label: string;
  source: "bot" | "seller" | "packer" | "desk";
  startedAt: number;
};

const SALES_BOTS: CastKey[] = ["jim", "dwight", "stanley", "phyllis", "andy"];

function badge(
  person: CastMember,
  order: WorkOrder,
  source: WorkBadge["source"],
): WorkBadge {
  return {
    castKey: person.key,
    person,
    orderId: order.id,
    client: order.client,
    status: order.status,
    label: `Working · ${shortStatus(order.status)} · ${order.client}`,
    source,
    startedAt: 0,
  };
}

function push(
  map: Map<CastKey, WorkBadge[]>,
  person: CastMember,
  order: WorkOrder,
  source: WorkBadge["source"],
) {
  const list = map.get(person.key) ?? [];
  if (list.some((b) => b.orderId === order.id)) {
    map.set(person.key, list);
    return;
  }
  list.push(badge(person, order, source));
  map.set(person.key, list);
}

/** Keep startedAt stable per cast+order. */
export function stampWorkStartedAt(
  badges: Map<CastKey, WorkBadge[]>,
  startedAt: Map<string, number>,
  now = Date.now(),
): Map<CastKey, WorkBadge[]> {
  const live = new Set<string>();
  const next = new Map<CastKey, WorkBadge[]>();

  for (const [key, list] of badges) {
    const stamped = list.map((row) => {
      const trackKey = `${key}:${row.orderId}`;
      live.add(trackKey);
      if (!startedAt.has(trackKey)) startedAt.set(trackKey, now);
      return { ...row, startedAt: startedAt.get(trackKey)! };
    });
    next.set(key, stamped);
  }

  for (const key of [...startedAt.keys()]) {
    if (!live.has(key)) startedAt.delete(key);
  }

  return next;
}

/**
 * Live: only real DB people (agent / seller / packer). No invented desks.
 * Showcase: Scranton path casting for the presentation.
 */
export function liveWorkBadges(
  orders: WorkOrder[],
  mode: "live" | "showcase" = "live",
): Map<CastKey, WorkBadge[]> {
  return mode === "live" ? liveStrictBadges(orders) : showcaseBadges(orders);
}

/** Strict Live — assign only when the DB names someone we can map. */
function liveStrictBadges(orders: WorkOrder[]): Map<CastKey, WorkBadge[]> {
  const badges = new Map<CastKey, WorkBadge[]>();

  const active = orders.filter(
    (o) => o.status !== "paid" && o.status !== "cancelled",
  );

  for (const order of active) {
    const agent = castForPerson(order.agentName);
    const seller = castForPerson(order.sellerName);
    const packer = castForPerson(order.packerName);

    if (
      order.status === "packaging" ||
      order.status === "pending_shipment" ||
      order.status === "sent"
    ) {
      if (packer) push(badges, packer, order, "packer");
      else if (agent) push(badges, agent, order, "bot");
      continue;
    }

    if (order.status === "taken" || order.status === "confirmed") {
      if (seller) push(badges, seller, order, "seller");
      else if (agent) push(badges, agent, order, "bot");
      continue;
    }

    if (order.status === "invoiced") {
      if (seller) push(badges, seller, order, "seller");
      else if (agent) push(badges, agent, order, "bot");
      continue;
    }

    if (order.status === "new") {
      if (agent) push(badges, agent, order, "bot");
      continue;
    }

    if (agent) push(badges, agent, order, "bot");
    else if (seller) push(badges, seller, order, "seller");
    else if (packer) push(badges, packer, order, "packer");
  }

  return badges;
}

/** Showcase theater — fixed Scranton desks for the demo path. */
function showcaseBadges(orders: WorkOrder[]): Map<CastKey, WorkBadge[]> {
  const badges = new Map<CastKey, WorkBadge[]>();
  let salesCursor = 0;

  const active = orders.filter(
    (o) => o.status !== "paid" && o.status !== "cancelled",
  );

  for (const order of active) {
    if (order.status === "new") {
      push(badges, CAST.pam, order, "desk");
      continue;
    }

    if (order.status === "taken") {
      const seller = castForPerson(order.sellerName);
      const botFace = order.agentName ? castForPerson(order.agentName) : null;
      if (seller) push(badges, seller, order, "seller");
      else if (botFace) push(badges, botFace, order, "bot");
      else {
        const key = SALES_BOTS[salesCursor % SALES_BOTS.length];
        salesCursor += 1;
        push(badges, CAST[key], order, "seller");
      }
      continue;
    }

    if (order.status === "confirmed") {
      push(badges, CAST.michael, order, "desk");
      continue;
    }

    if (
      order.status === "packaging" ||
      order.status === "pending_shipment" ||
      order.status === "sent"
    ) {
      const packer = castForPerson(order.packerName) ?? CAST.darryl;
      push(badges, packer, order, "packer");
      continue;
    }

    if (order.status === "invoiced") {
      push(badges, CAST.angela, order, "desk");
    }
  }

  return badges;
}

/** Flat list for ticker / detail (one entry per cast, first job). */
export function primaryWorkBadges(
  badges: Map<CastKey, WorkBadge[]>,
): Map<CastKey, WorkBadge> {
  const out = new Map<CastKey, WorkBadge>();
  for (const [key, list] of badges) {
    if (list[0]) out.set(key, list[0]);
  }
  return out;
}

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

export function allCast(): CastMember[] {
  return Object.values(CAST);
}
