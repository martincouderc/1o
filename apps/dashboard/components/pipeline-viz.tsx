"use client";

import { PIPELINE_STATUSES, statusLabel } from "@/lib/order-status";

export function PipelineViz({
  counts,
  pulseKey,
}: {
  counts: Record<string, number>;
  pulseKey: number;
}) {
  const max = Math.max(1, ...PIPELINE_STATUSES.map((s) => counts[s] ?? 0));
  const total = PIPELINE_STATUSES.reduce((sum, s) => sum + (counts[s] ?? 0), 0);
  const active = PIPELINE_STATUSES.filter(
    (s) => s !== "paid" && (counts[s] ?? 0) > 0,
  ).length;

  return (
    <div className="flex min-h-0 flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-[10px] tracking-[0.16em] text-muted uppercase">Live flow</p>
        <p className="num text-xs text-muted">
          {total} open · {active} stages hot
          <span className="ml-2 inline-flex items-center gap-1 text-marker">
            <span className="live-dot" />
            1s
          </span>
        </p>
      </div>
      <div className="flex h-16 items-end gap-1 sm:h-20 sm:gap-1.5" key={pulseKey}>
        {PIPELINE_STATUSES.map((status) => {
          const n = counts[status] ?? 0;
          const h = n === 0 ? 4 : Math.max(10, Math.round((n / max) * 100));
          return (
            <div key={status} className="group flex min-w-0 flex-1 flex-col items-center gap-1">
              <span className="num text-[10px] text-muted opacity-0 transition group-hover:opacity-100 sm:opacity-100">
                {n}
              </span>
              <div
                className={`pipe-bar w-full rounded-sm ${n > 0 ? "pipe-bar-hot" : "bg-wall"}`}
                style={{ height: `${h}%` }}
                title={`${statusLabel(status)}: ${n}`}
              />
              <span className="w-full truncate text-center text-[8px] leading-none tracking-wide text-muted uppercase sm:text-[9px]">
                {shortLabel(status)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function shortLabel(status: string) {
  const map: Record<string, string> = {
    new: "New",
    taken: "Taken",
    confirmed: "Conf",
    pending_warehouse: "Whse",
    packaging: "Pack",
    pending_shipment: "Ship",
    sent: "Sent",
    invoiced: "Inv",
    paid: "Paid",
  };
  return map[status] ?? status;
}
