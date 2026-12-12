"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DeskDetail } from "@/components/desk-detail";
import {
  FloorPlan,
  type FloorAgent,
  type FloorOrder,
  type Selection,
} from "@/components/floor-plan";
import { ModeToggle } from "@/components/mode-toggle";
import { PipelineViz } from "@/components/pipeline-viz";
import { CAST, castForPerson, type CastKey, type CastMember } from "@/lib/cast";
import { zoneForStatus } from "@/lib/floor";
import { readStoredMode, storeMode, type BoardMode } from "@/lib/mode";
import { PIPELINE_STATUSES, whoLabel } from "@/lib/order-status";
import { getSupabaseBrowser } from "@/lib/supabase-browser";
import { liveWorkBadges } from "@/lib/work";

type Agent = { id: string; name: string; status: string };

type BoardOrder = {
  id: string;
  status: string;
  is_demo: boolean;
  current_agent_id: string | null;
  clients: { name: string } | { name: string }[] | null;
  seller: { first_name: string; last_name: string } | { first_name: string; last_name: string }[] | null;
  packer: { first_name: string; last_name: string } | { first_name: string; last_name: string }[] | null;
  order_items: { quantity: number; unit_price_cents: number }[] | null;
};

type Activity = {
  id: string;
  summary: string;
  order_id: string | null;
};

type View = "floor" | "process";

function one<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

function fullName(person: { first_name: string; last_name: string } | null) {
  return person ? `${person.first_name} ${person.last_name}` : null;
}

function orderTotal(order: BoardOrder) {
  return (order.order_items ?? []).reduce(
    (sum, item) => sum + item.quantity * item.unit_price_cents,
    0,
  );
}

function faceForOrder(
  order: BoardOrder,
  agentsById: Map<string, Agent>,
): CastMember | null {
  const agent = order.current_agent_id
    ? agentsById.get(order.current_agent_id)?.name
    : null;
  const fromAgent = castForPerson(agent ?? null);
  if (fromAgent) return fromAgent;
  if (order.status === "packaging" || order.status === "pending_shipment" || order.status === "sent") {
    return castForPerson(fullName(one(order.packer))) ?? CAST.darryl;
  }
  if (order.status === "invoiced" || order.status === "paid") {
    return castForPerson(fullName(one(order.seller))) ?? CAST.angela;
  }
  if (order.status === "new") return CAST.michael;
  return castForPerson(fullName(one(order.seller))) ?? CAST.jim;
}

const POLL_MS = 1000;

export function StatusBoard() {
  const [mode, setMode] = useState<BoardMode>("showcase");
  const [view, setView] = useState<View>("floor");
  const [orders, setOrders] = useState<BoardOrder[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [activity, setActivity] = useState<Activity[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [tick, setTick] = useState(0);
  const [pulseKey, setPulseKey] = useState(0);
  const [selection, setSelection] = useState<Selection>(null);
  const [dropping, setDropping] = useState(false);
  const [dropNote, setDropNote] = useState<string | null>(null);
  const prevSig = useRef("");
  const loading = useRef(false);

  useEffect(() => {
    setMode(readStoredMode());
    setReady(true);
  }, []);

  const load = useCallback(async () => {
    if (loading.current) return;
    loading.current = true;
    try {
      const db = getSupabaseBrowser();
      const isDemo = mode === "showcase";

      const [ordersRes, agentsRes, activityRes] = await Promise.all([
        db
          .from("orders")
          .select(
            "id, status, is_demo, current_agent_id, clients(name), seller:employees!sold_by(first_name, last_name), packer:employees!packaging_by(first_name, last_name), order_items(quantity, unit_price_cents)",
          )
          .eq("is_demo", isDemo)
          .neq("status", "cancelled")
          .order("ordered_on", { ascending: false }),
        db.from("agents").select("id, name, status").order("name"),
        db
          .from("activity_events")
          .select("id, summary, order_id, created_at")
          .order("created_at", { ascending: false })
          .limit(8),
      ]);

      if (ordersRes.error) throw ordersRes.error;
      if (agentsRes.error) throw agentsRes.error;
      if (activityRes.error) throw activityRes.error;

      const nextOrders = (ordersRes.data ?? []) as BoardOrder[];
      const orderIds = new Set(nextOrders.map((row) => row.id));
      const snap = Object.fromEntries(
        nextOrders.map((o) => [o.id, `${o.status}|${o.current_agent_id ?? ""}`]),
      );
      const sig = JSON.stringify(snap);

      if (sig !== prevSig.current) {
        if (prevSig.current) setPulseKey((k) => k + 1);
        prevSig.current = sig;
      }

      setOrders(nextOrders);
      setAgents((agentsRes.data ?? []) as Agent[]);
      setActivity(
        ((activityRes.data ?? []) as Activity[]).filter(
          (event) => !event.order_id || orderIds.has(event.order_id),
        ),
      );
      setError(null);
      setTick((t) => t + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load board");
    } finally {
      loading.current = false;
    }
  }, [mode]);

  useEffect(() => {
    if (!ready) return;
    void load();
    const poll = window.setInterval(() => void load(), POLL_MS);
    const db = getSupabaseBrowser();
    const channel = db
      .channel(`board-${mode}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => void load())
      .on("postgres_changes", { event: "*", schema: "public", table: "agents" }, () => void load())
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "activity_events" },
        () => void load(),
      )
      .subscribe();

    return () => {
      window.clearInterval(poll);
      void db.removeChannel(channel);
    };
  }, [mode, ready, load]);

  const agentsById = useMemo(() => {
    const map = new Map<string, Agent>();
    for (const agent of agents) map.set(agent.id, agent);
    return map;
  }, [agents]);

  const floorOrders: FloorOrder[] = useMemo(
    () =>
      orders.map((order) => {
        const agent = order.current_agent_id
          ? agentsById.get(order.current_agent_id)?.name
          : null;
        return {
          id: order.id,
          status: order.status,
          client: one(order.clients)?.name ?? "Client",
          totalCents: orderTotal(order),
          who: whoLabel({
            status: order.status,
            agentName: agent,
            sellerName: fullName(one(order.seller)),
            packerName: fullName(one(order.packer)),
          }),
          face: faceForOrder(order, agentsById),
          agentId: order.current_agent_id,
          lineCount: order.order_items?.length ?? 0,
        };
      }),
    [orders, agentsById],
  );

  const floorAgents: FloorAgent[] = useMemo(
    () =>
      agents.map((agent) => {
        const face = castForPerson(agent.name);
        const order = floorOrders.find((o) => o.agentId === agent.id) ?? null;
        return {
          id: agent.id,
          name: agent.name,
          status: agent.status,
          face,
          zone: order ? zoneForStatus(order.status) : face ? zoneForStatus("taken") : "sales",
          order,
        };
      }),
    [agents, floorOrders],
  );

  const workByCast = useMemo(
    () =>
      liveWorkBadges(
        orders.map((order) => ({
          id: order.id,
          status: order.status,
          client: one(order.clients)?.name ?? "Client",
          agentId: order.current_agent_id,
          agentName: order.current_agent_id
            ? agentsById.get(order.current_agent_id)?.name ?? null
            : null,
          sellerName: fullName(one(order.seller)),
          packerName: fullName(one(order.packer)),
        })),
      ),
    [orders, agentsById],
  );

  const counts = useMemo(() => {
    const out: Record<string, number> = {};
    for (const status of PIPELINE_STATUSES) out[status] = 0;
    for (const order of orders) {
      out[order.status] = (out[order.status] ?? 0) + 1;
    }
    return out;
  }, [orders]);

  // Keep selection + work labels fresh every poll
  useEffect(() => {
    if (!selection) return;
    if (selection.kind === "order") {
      const next = floorOrders.find((o) => o.id === selection.order.id);
      if (next)
        setSelection({
          kind: "order",
          order: next,
          zone: zoneForStatus(next.status),
        });
    } else if (selection.kind === "agent") {
      const next = floorAgents.find((a) => a.id === selection.agent.id);
      if (next) setSelection({ kind: "agent", agent: next });
    } else if (selection.kind === "person") {
      setSelection({
        ...selection,
        work: workByCast.get(selection.key as CastKey) ?? null,
      });
    }
  }, [floorOrders, floorAgents, workByCast]); // eslint-disable-line react-hooks/exhaustive-deps

  async function dropFakeOrder() {
    if (dropping) return;
    setDropping(true);
    setDropNote(null);
    try {
      const db = getSupabaseBrowser();
      const { data, error: rpcError } = await db.rpc("drop_fake_order", {
        p_is_demo: mode === "showcase",
      });
      if (rpcError) throw rpcError;
      const row = Array.isArray(data) ? data[0] : data;
      if (row?.client_name) {
        setDropNote(
          `Dropped for ${row.client_name} — ${row.line_count ?? "?"} lines. In Conference room (New).`,
        );
      } else {
        setDropNote("Fake order dropped into New.");
      }
      setView("floor");
      await load();
    } catch (err) {
      setDropNote(err instanceof Error ? err.message : "Could not drop order");
    } finally {
      setDropping(false);
    }
  }

  return (
    <div className="board-shell flex min-h-0 flex-1 flex-col gap-2">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1 rounded-sm border border-line bg-sheet p-0.5 text-xs sm:text-sm">
          {(
            [
              ["floor", "Floor plan"],
              ["process", "Operating process"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              className={
                view === id
                  ? "rounded-sm bg-marker px-2.5 py-1 text-sheet"
                  : "rounded-sm px-2.5 py-1 text-muted hover:text-ink"
              }
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="hidden items-center gap-1 text-[11px] text-muted sm:inline-flex">
            <span className="live-dot" />
            poll {POLL_MS / 1000}s · {tick}
          </span>
          <button
            type="button"
            onClick={() => void dropFakeOrder()}
            disabled={dropping}
            className="rounded-sm bg-accent px-3 py-1.5 text-sm text-sheet hover:brightness-110 disabled:opacity-60"
          >
            {dropping ? "Dropping…" : "Drop fake order"}
          </button>
          <ModeToggle
            mode={mode}
            onChange={(next) => {
              setMode(next);
              storeMode(next);
            }}
          />
        </div>
      </div>

      {dropNote ? <p className="shrink-0 truncate text-xs text-marker">{dropNote}</p> : null}
      {error ? <p className="shrink-0 text-sm text-accent">{error}</p> : null}

      {view === "process" ? (
        <div className="whiteboard flex min-h-0 flex-1 flex-col gap-3 overflow-hidden rounded-sm p-3">
          <PipelineViz counts={counts} pulseKey={pulseKey} />
          <p className="text-sm text-muted">
            Orders move rooms as status advances: Conference (new) → Sales → Warehouse → Accounting.
          </p>
          <div className="grid min-h-0 flex-1 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-5 lg:grid-cols-9">
            {PIPELINE_STATUSES.map((status) => (
              <div key={status} className="rounded-sm border border-line/50 bg-wall/30 p-2">
                <p className="text-[9px] tracking-wide text-marker uppercase">
                  {status.replaceAll("_", " ")}
                </p>
                <p className="num text-lg">{counts[status] ?? 0}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-2 lg:flex-row">
          <FloorPlan
            orders={floorOrders}
            agents={floorAgents}
            workByCast={workByCast}
            selection={selection}
            onSelect={setSelection}
          />
          <DeskDetail selection={selection} activity={activity} workByCast={workByCast} />
        </div>
      )}
    </div>
  );
}
