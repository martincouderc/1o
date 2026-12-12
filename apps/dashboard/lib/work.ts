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
  /** Short live label under the face */
  label: string;
  source: "bot" | "seller" | "packer";
};

/**
 * Who is actively on which order right now.
 * Bot claim wins for Dwight/Jim; otherwise seller/packer ownership.
 * When a bot releases or another bot takes over, that key drops off.
 */
export function liveWorkBadges(orders: WorkOrder[]): Map<CastKey, WorkBadge> {
  const badges = new Map<CastKey, WorkBadge>();

  const active = orders.filter(
    (o) => o.status !== "paid" && o.status !== "cancelled",
  );

  // Packers / sellers first; bots overwrite for Jim/Dwight when claimed.
  for (const order of active) {
    const packer = castForPerson(order.packerName);
    if (
      packer &&
      (order.status === "packaging" ||
        order.status === "pending_shipment" ||
        order.status === "sent")
    ) {
      badges.set(packer.key, {
        castKey: packer.key,
        person: packer,
        orderId: order.id,
        client: order.client,
        status: order.status,
        label: `${shortStatus(order.status)} · ${order.client}`,
        source: "packer",
      });
    }

    const seller = castForPerson(order.sellerName);
    if (
      seller &&
      (order.status === "taken" ||
        order.status === "confirmed" ||
        order.status === "pending_warehouse" ||
        order.status === "invoiced")
    ) {
      // Don't steal a packer's badge on warehouse stages
      if (!badges.has(seller.key) || badges.get(seller.key)?.source !== "packer") {
        badges.set(seller.key, {
          castKey: seller.key,
          person: seller,
          orderId: order.id,
          client: order.client,
          status: order.status,
          label: `${shortStatus(order.status)} · ${order.client}`,
          source: "seller",
        });
      }
    }
  }

  for (const order of active) {
    if (!order.agentId || !order.agentName) continue;
    const botFace = castForPerson(order.agentName);
    if (!botFace) continue;
    badges.set(botFace.key, {
      castKey: botFace.key,
      person: botFace,
      orderId: order.id,
      client: order.client,
      status: order.status,
      label: `Working · ${order.client}`,
      source: "bot",
    });
  }

  return badges;
}

function shortStatus(status: string) {
  const map: Record<string, string> = {
    new: "New",
    taken: "Taken",
    confirmed: "Confirmed",
    pending_warehouse: "Warehouse",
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
