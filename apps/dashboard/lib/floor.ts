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
  michael: "michaels",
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
  michaels: "World's Best Boss. Oversight, pep talks, and occasional crises.",
  conference: "New orders land here until Sales takes them.",
  annex: "Customer service, QA, HR, and whatever Creed is doing.",
  sales: "Taken and confirmed orders — sellers own the path.",
  accounting: "Invoiced and paid. Angela is watching.",
  reception: "Pam knows everything that walks through the door.",
  warehouse: "Pending warehouse → packaging → shipment → sent.",
};

/** Where an order sits on the floor by status. */
export function zoneForStatus(status: string): ZoneId {
  switch (status) {
    case "new":
      return "conference";
    case "taken":
    case "confirmed":
      return "sales";
    case "pending_warehouse":
    case "packaging":
    case "pending_shipment":
    case "sent":
      return "warehouse";
    case "invoiced":
    case "paid":
      return "accounting";
    default:
      return "conference";
  }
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
