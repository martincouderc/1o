"use client";

import { Face } from "@/components/face";
import type { CastMember } from "@/lib/cast";
import { formatDuration } from "@/lib/format";
import type { WorkBadge } from "@/lib/work";

export type TickerEvent = {
  id: string;
  summary: string;
  face?: CastMember | null;
};

export function ActionTicker({
  work,
  latest,
  now,
  running,
}: {
  work: WorkBadge[];
  latest: TickerEvent | null;
  now: number;
  running: boolean;
}) {
  const primary = work[0] ?? null;

  return (
    <div className={`action-ticker ${running ? "action-ticker-running" : ""}`}>
      <div className="action-ticker-live">
        <span className="live-dot" />
        <span className="action-ticker-kicker">
          {running ? "Office running" : primary ? "Happening now" : "Waiting"}
        </span>
      </div>

      {primary ? (
        <div className="action-ticker-main">
          <Face person={primary.person} size="sm" />
          <p className="action-ticker-copy">
            <span className="font-semibold text-ink">{primary.person.name.split(" ")[0]}</span>
            {" · "}
            <span className="text-accent">{shortStatus(primary.status)}</span>
            {" · "}
            <span>{primary.client}</span>
            <span className="num ml-2 text-marker">{formatDuration(now - primary.startedAt)}</span>
          </p>
        </div>
      ) : (
        <p className="action-ticker-copy text-muted">
          {running
            ? "Advancing the next order through the branch…"
            : "Flip Run office (Showcase) or wait for a live bot claim."}
        </p>
      )}

      {latest ? (
        <p className="action-ticker-latest" title={latest.summary}>
          {latest.summary}
        </p>
      ) : null}
    </div>
  );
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
  return map[status] ?? status;
}
