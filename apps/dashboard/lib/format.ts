const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

const dates = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export function formatMoney(cents: number) {
  return money.format(cents / 100);
}

export function formatDate(value: string) {
  return dates.format(new Date(`${value}T00:00:00Z`));
}

export function statusLabel(status: string) {
  if (status === "open") return "Open";
  if (status === "fulfilled") return "Fulfilled";
  if (status === "cancelled") return "Cancelled";
  return status;
}
