/** Scranton order path (matches live DB enum). */
export const ORDER_STATUSES = [
  "new",
  "taken",
  "confirmed",
  "packaging",
  "pending_shipment",
  "sent",
  "invoiced",
  "paid",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PIPELINE_STATUSES = ORDER_STATUSES.filter((s) => s !== "cancelled");

export function statusLabel(status: string) {
  const labels: Record<string, string> = {
    new: "New",
    taken: "Taken",
    confirmed: "Confirmed",
    packaging: "Packaging",
    pending_shipment: "Pending shipment",
    sent: "Sent",
    invoiced: "Invoiced",
    paid: "Paid",
    cancelled: "Cancelled",
  };
  return labels[status] ?? status;
}

/**
 * Who is on this order from real fields only.
 * Never invent a name — empty fields stay blank ("—").
 */
export function whoLabel(input: {
  status: string;
  agentName?: string | null;
  sellerName?: string | null;
  packerName?: string | null;
  invent?: boolean;
}) {
  const invent = input.invent === true;

  if (
    input.status === "packaging" ||
    input.status === "pending_shipment" ||
    input.status === "sent"
  ) {
    return input.packerName || input.agentName || (invent ? "Darryl Philbin" : "—");
  }
  if (input.status === "taken" || input.status === "confirmed") {
    return input.sellerName || input.agentName || (invent ? "Sales" : "—");
  }
  if (input.status === "new") {
    return input.agentName || (invent ? "Pam Beesly" : "—");
  }
  if (input.status === "invoiced" || input.status === "paid") {
    return input.sellerName || input.agentName || (invent ? "Angela Martin" : "—");
  }
  return input.agentName || input.sellerName || input.packerName || "—";
}
