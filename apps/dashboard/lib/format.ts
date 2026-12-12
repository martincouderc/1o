import { statusLabel as labelStatus } from "@/lib/order-status";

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

/** Short readable order number from a uuid (e.g. 4821). */
export function formatOrderNo(id: string) {
  const hex = id.replace(/-/g, "").slice(-5);
  const n = Number.parseInt(hex, 16);
  if (Number.isNaN(n)) return "0000";
  return String(n % 10000).padStart(4, "0");
}

export function formatDate(value: string) {
  return dates.format(new Date(`${value}T00:00:00Z`));
}

/** Live elapsed time: 12s · 3m 04s · 1h 12m */
export function formatDuration(ms: number) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  if (totalSec < 60) return `${totalSec}s`;
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins < 60) return `${mins}m ${secs.toString().padStart(2, "0")}s`;
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hours}h ${remMins}m`;
}

export function statusLabel(status: string) {
  return labelStatus(status);
}
