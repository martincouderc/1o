/** Official Scranton order path — see GLOSSARY.md / docs/orders.md */
export const ORDER_STATUSES = [
  "new",
  "taken",
  "confirmed",
  "pending_warehouse",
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
    pending_warehouse: "Pending warehouse",
    packaging: "Packaging",
    pending_shipment: "Pending shipment",
    sent: "Sent",
    invoiced: "Invoiced",
    paid: "Paid",
    cancelled: "Cancelled",
  };
  return labels[status] ?? status;
}

/** Who is marked on this stage (glossary + live schema). */
export function whoLabel(input: {
  status: string;
  agentName?: string | null;
  sellerName?: string | null;
  packerName?: string | null;
}) {
  if (input.agentName) return input.agentName;
  if (input.status === "packaging" || input.status === "pending_shipment" || input.status === "sent") {
    return input.packerName || "Warehouse";
  }
  if (
    input.status === "taken" ||
    input.status === "confirmed" ||
    input.status === "pending_warehouse"
  ) {
    return input.sellerName || "Sales";
  }
  if (input.status === "invoiced" || input.status === "paid") {
    return input.sellerName || "Accounting";
  }
  return "—";
}
