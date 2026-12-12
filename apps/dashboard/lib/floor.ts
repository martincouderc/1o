import { CAST, castForPerson, type CastKey, type CastMember } from "@/lib/cast";

export type ZoneId =
  | "michaels"
  | "conference"
  | "annex"
  | "sales"
  | "accounting"
  | "reception"
  | "warehouse";

export type ZoneDef = {
  id: ZoneId;
  label: string;
  /** CSS grid area name */
  area: string;
  dashed?: boolean;
};

/** Scranton floor — matches the Office layout idea. */
export const ZONES: ZoneDef[] = [
  { id: "michaels", label: "Michael's office", area: "michaels" },
  { id: "conference", label: "Conference room", area: "conference" },
  { id: "annex", label: "The annex", area: "annex" },
  { id: "sales", label: "Sales bullpen", area: "sales" },
  { id: "accounting", label: "Accounting", area: "accounting" },
  { id: "reception", label: "Reception", area: "reception" },
  { id: "warehouse", label: "Warehouse", area: "warehouse", dashed: true },
];

/** Home desk for each cast member. */
export const HOME_ZONE: Record<CastKey, ZoneId> = {
  michael: "conference",
  dwight: "sales",
  jim: "sales",
  stanley: "sales",
  phyllis: "sales",
  andy: "sales",
  pam: "reception",
  angela: "accounting",
  kevin: "accounting",
  oscar: "accounting",
  darryl: "warehouse",
  kelly: "annex",
  ryan: "annex",
  creed: "annex",
  toby: "annex",
};

export const ZONE_BLURB: Record<ZoneId, string> = {
  michaels: "World's Best Boss office — Michael takes confirmations in Conference.",
  conference: "Michael receives confirmed deals here, then they go to warehouse.",
  annex: "Customer service, QA, HR, and whatever Creed is doing.",
  sales: "Taken orders — sales bots own the path.",
  accounting: "After warehouse: invoiced and paid.",
  reception: "New orders hit Pam first.",
  warehouse: "Packaging → ship ready → sent.",
};

/** Short room names for move captions. */
export const ZONE_SHORT: Record<ZoneId, string> = {
  michaels: "Michael's",
  conference: "Conference",
  annex: "Annex",
  sales: "Sales",
  accounting: "Accounting",
  reception: "Reception",
  warehouse: "Warehouse",
};

export type OrderFlight = {
  key: string;
  orderId: string;
  no: string;
  client: string;
  from: ZoneId;
  to: ZoneId;
  fromStatus: string;
  toStatus: string;
};

/**
 * Order path across real rooms:
 * Reception (new) → Sales (taken) → Conference (confirmed) →
 * Warehouse (pack…sent) → Accounting (invoiced/paid)
 */
export function zoneForStatus(status: string): ZoneId {
  switch (status) {
    case "new":
      return "reception";
    case "taken":
      return "sales";
    case "confirmed":
      return "conference";
    case "pending_warehouse":
    case "packaging":
    case "pending_shipment":
    case "sent":
      return "warehouse";
    case "invoiced":
    case "paid":
      return "accounting";
    default:
      return "reception";
  }
}

/** Bots always stand at their fixed home desk. */
export function deskZoneForCast(
  key: CastKey,
  _workStatus?: string | null,
): ZoneId {
  return HOME_ZONE[key];
}

export function personForAgentName(name: string): CastMember | null {
  return castForPerson(name);
}

export function homePeople(): { person: CastMember; zone: ZoneId }[] {
  return (Object.keys(HOME_ZONE) as CastKey[]).map((key) => ({
    person: CAST[key],
    zone: HOME_ZONE[key],
  }));
}
