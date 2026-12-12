"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ActionTicker } from "@/components/action-ticker";
import { DeskDetail } from "@/components/desk-detail";
import { Face } from "@/components/face";
import {
  FloorPlan,
  type FloorAgent,
  type FloorOrder,
  type Selection,
} from "@/components/floor-plan";
import { ModeToggle } from "@/components/mode-toggle";
import { PipelineViz } from "@/components/pipeline-viz";
import { CAST, castForPerson, type CastKey, type CastMember } from "@/lib/cast";
import { deskZoneForCast, zoneForStatus, type OrderFlight } from "@/lib/floor";
import { formatMoney, formatOrderNo } from "@/lib/format";
import { readStoredMode, storeMode, type BoardMode } from "@/lib/mode";
import { PIPELINE_STATUSES, whoLabel } from "@/lib/order-status";
import { getSupabaseBrowser } from "@/lib/supabase-browser";
import { liveWorkBadges, primaryWorkBadges, stampWorkStartedAt } from "@/lib/work";

type Agent = { id: string; name: string; status: string };

type BoardOrder = {
  id: string;
  status: string;
  is_demo: boolean;
  ordered_on: string | null;
  current_agent_id: string | null;
  clients: { name: string } | { name: string }[] | null;
  seller: { first_name: string; last_name: string } | { first_name: string; last_name: string }[] | null;
  packer: { first_name: string; last_name: string } | { first_name: string; last_name: string }[] | null;
  order_items:
    | {
        quantity: number;
        unit_price_cents: number;
        products: { name: string } | { name: string }[] | null;
      }[]
    | null;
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
  invent: boolean,
): CastMember | null {
  const agent = order.current_agent_id
    ? castForPerson(agentsById.get(order.current_agent_id)?.name ?? null)
    : null;
  const seller = castForPerson(fullName(one(order.seller)));
  const packer = castForPerson(fullName(one(order.packer)));

  if (
    order.status === "packaging" ||
    order.status === "pending_shipment" ||
    order.status === "sent"
  ) {
    return packer ?? agent ?? (invent ? CAST.darryl : null);
  }
  if (order.status === "taken" || order.status === "confirmed") {
    if (invent && order.status === "confirmed") return CAST.michael;
    return seller ?? agent ?? (invent ? CAST.jim : null);
  }
  if (order.status === "new") {
    return agent ?? (invent ? CAST.pam : null);
  }
  if (order.status === "invoiced" || order.status === "paid") {
    return seller ?? agent ?? (invent ? CAST.angela : null);
  }
  return agent ?? seller ?? packer;
}

const POLL_MS = 400;
const RUN_TICK_MS = 1600;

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
  const [now, setNow] = useState(() => Date.now());
  const [movedOrderIds, setMovedOrderIds] = useState<Set<string>>(() => new Set());
  const [orderFlights, setOrderFlights] = useState<OrderFlight[]>([]);
  const [officeRunning, setOfficeRunning] = useState(false);
  const [latestMove, setLatestMove] = useState<string | null>(null);
  const prevSig = useRef("");
  const prevStatus = useRef<Map<string, string>>(new Map());
  const workStartedAt = useRef<Map<string, number>>(new Map());
  const loadGen = useRef(0);
  const moveClearTimer = useRef<number | null>(null);
  const ticking = useRef(false);

  useEffect(() => {
    setMode(readStoredMode());
    setReady(true);
  }, []);

  useEffect(() => {
    const clock = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(clock);
  }, []);

  useEffect(() => {
    return () => {
      if (moveClearTimer.current) window.clearTimeout(moveClearTimer.current);
    };
  }, []);

  const load = useCallback(async () => {
    const gen = ++loadGen.current;
    try {
      const db = getSupabaseBrowser();
      const isDemo = mode === "showcase";

      const ordersQuery = db
        .from("orders")
        .select(
          "id, status, is_demo, ordered_on, current_agent_id, clients(name), seller:employees!sold_by(first_name, last_name), packer:employees!packaging_by(first_name, last_name), order_items(quantity, unit_price_cents, products(name))",
        )
        .eq("is_demo", isDemo)
        .neq("status", "cancelled")
        .neq("status", "paid")
        .order("ordered_on", { ascending: false });

      const [ordersRes, agentsRes, activityRes] = await Promise.all([
        ordersQuery,
        db.from("agents").select("id, name, status").order("name"),
        db
          .from("activity_events")
          .select("id, summary, order_id, created_at")
          .order("created_at", { ascending: false })
          .limit(40),
      ]);

      if (gen !== loadGen.current) return;
      if (ordersRes.error) throw ordersRes.error;
      if (agentsRes.error) throw agentsRes.error;
      if (activityRes.error) throw activityRes.error;

      const nextOrders = (ordersRes.data ?? []) as BoardOrder[];
      const orderIds = new Set(nextOrders.map((row) => row.id));
      const snap = Object.fromEntries(
        nextOrders.map((o) => [o.id, `${o.status}|${o.current_agent_id ?? ""}`]),
      );
      const sig = JSON.stringify(snap);
      const changed = sig !== prevSig.current;

      const moved = new Set<string>();
      const flights: OrderFlight[] = [];
      const stamp = Date.now();
      for (const order of nextOrders) {
        const prev = prevStatus.current.get(order.id);
        if (prev && prev !== order.status) {
          moved.add(order.id);
          flights.push({
            key: `${order.id}-${stamp}`,
            orderId: order.id,
            no: formatOrderNo(order.id),
            client: one(order.clients)?.name ?? "Client",
            from: zoneForStatus(prev),
            to: zoneForStatus(order.status),
            fromStatus: prev,
            toStatus: order.status,
          });
        }
        prevStatus.current.set(order.id, order.status);
      }
      for (const id of [...prevStatus.current.keys()]) {
        if (!orderIds.has(id)) prevStatus.current.delete(id);
      }

      const apply = () => {
        if (changed) {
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
        if (moved.size > 0) {
          setMovedOrderIds(moved);
          setOrderFlights(flights);
          if (moveClearTimer.current) window.clearTimeout(moveClearTimer.current);
          moveClearTimer.current = window.setTimeout(() => {
            setMovedOrderIds(new Set());
            setOrderFlights([]);
            moveClearTimer.current = null;
          }, 4200);
        }
        setError(null);
        setTick((t) => t + 1);
      };

      const doc = document as Document & {
        startViewTransition?: (cb: () => void) => { finished: Promise<void> };
      };
      if (changed && moved.size > 0 && typeof doc.startViewTransition === "function") {
        doc.startViewTransition(() => {
          flushSync(apply);
        });
      } else {
        apply();
      }
    } catch (err) {
      if (gen !== loadGen.current) return;
      setError(err instanceof Error ? err.message : "Failed to load board");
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

  const invent = mode === "showcase";

  const floorOrders: FloorOrder[] = useMemo(
    () =>
      orders.map((order) => {
        const agent = order.current_agent_id
          ? agentsById.get(order.current_agent_id)?.name
          : null;
        const sellerName = fullName(one(order.seller));
        const packerName = fullName(one(order.packer));
        const lines = (order.order_items ?? []).map((item) => ({
          name: one(item.products)?.name ?? "Item",
          quantity: item.quantity,
          unitPriceCents: item.unit_price_cents,
        }));
        return {
          id: order.id,
          status: order.status,
          client: one(order.clients)?.name ?? "Client",
          totalCents: orderTotal(order),
          who: whoLabel({
            status: order.status,
            agentName: agent,
            sellerName,
            packerName,
            invent,
          }),
          face: faceForOrder(order, agentsById, invent),
          agentId: order.current_agent_id,
          lineCount: lines.length,
          lines,
          sellerName,
          packerName,
          orderedOn: order.ordered_on,
        };
      }),
    [orders, agentsById, invent],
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
          zone: face ? deskZoneForCast(face.key) : "sales",
          order,
        };
      }),
    [agents, floorOrders],
  );

  const workByCast = useMemo(() => {
    const raw = liveWorkBadges(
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
      mode,
    );
    return stampWorkStartedAt(raw, workStartedAt.current);
  }, [orders, agentsById, mode]);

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
          atKey: selection.atKey,
        });
      else setSelection(null);
    } else if (selection.kind === "agent") {
      const next = floorAgents.find((a) => a.id === selection.agent.id);
      if (next) setSelection({ kind: "agent", agent: next });
    } else if (selection.kind === "person") {
      const key = selection.key as CastKey;
      setSelection({
        ...selection,
        zone: deskZoneForCast(key),
        work: workByCast.get(key)?.[0] ?? null,
      });
    }
  }, [floorOrders, floorAgents, workByCast]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (mode !== "showcase") setOfficeRunning(false);
  }, [mode]);

  useEffect(() => {
    if (!officeRunning || mode !== "showcase") return;

    const runTick = async () => {
      if (ticking.current) return;
      ticking.current = true;
      try {
        const db = getSupabaseBrowser();
        const { data, error: rpcError } = await db.rpc("run_showcase_tick");
        if (rpcError) throw rpcError;
        const row = Array.isArray(data) ? data[0] : data;
        if (row?.summary) {
          setLatestMove(row.summary as string);
          setDropNote(row.summary as string);
        }
        await load();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Showcase tick failed");
        setOfficeRunning(false);
      } finally {
        ticking.current = false;
      }
    };

    void runTick();
    const id = window.setInterval(() => void runTick(), RUN_TICK_MS);
    return () => window.clearInterval(id);
  }, [officeRunning, mode, load]);

  async function dropFakeOrder() {
    if (dropping || mode !== "showcase") return;
    setDropping(true);
    setDropNote(null);
    try {
      const db = getSupabaseBrowser();
      const { data, error: rpcError } = await db.rpc("drop_fake_order", {
        p_is_demo: true,
      });
      if (rpcError) throw rpcError;
      const row = Array.isArray(data) ? data[0] : data;
      if (row?.client_name) {
        const what = row.product_name
          ? `${row.client_name} ordered ${row.product_name}`
          : `${row.client_name} — new order`;
        setDropNote(`${what} → Reception.`);
      } else {
        setDropNote("New order landed at Reception.");
      }
      setView("floor");
      await load();
    } catch (err) {
      setDropNote(err instanceof Error ? err.message : "Could not add order");
    } finally {
      setDropping(false);
    }
  }

  const workPrimary = useMemo(() => primaryWorkBadges(workByCast), [workByCast]);
  const workList = useMemo(() => [...workPrimary.values()], [workPrimary]);
  const liveEmpty = mode === "live" && floorOrders.length === 0;

  return (
    <div className="board-shell flex min-h-0 flex-1 flex-col gap-1.5">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1 rounded-sm border border-line bg-sheet p-0.5 text-xs sm:text-sm">
          {(
            [
              ["floor", "Floor plan"],
              ["process", "Pipeline"],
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
          <button
            type="button"
            onClick={() => {
              if (mode !== "showcase") {
                setMode("showcase");
                storeMode("showcase");
                setOfficeRunning(true);
                return;
              }
              setOfficeRunning((v) => !v);
            }}
            className={
              officeRunning && mode === "showcase"
                ? "run-office-btn run-office-btn-on"
                : "run-office-btn"
            }
          >
            {officeRunning && mode === "showcase"
              ? "● Running — stop"
              : "▶ Run office"}
          </button>
          {mode === "showcase" ? (
            <button
              type="button"
              onClick={() => void dropFakeOrder()}
              disabled={dropping}
              className="rounded-sm bg-accent px-3 py-1.5 text-sm text-sheet hover:brightness-110 disabled:opacity-60"
            >
                {dropping ? "Adding…" : "New order"}
            </button>
          ) : null}
          <ModeToggle
            mode={mode}
            onChange={(next) => {
              setMode(next);
              storeMode(next);
              setDropNote(null);
              setLatestMove(null);
              setSelection(null);
              if (next !== "showcase") setOfficeRunning(false);
            }}
          />
        </div>
      </div>

      <ActionTicker
        work={workList}
        latest={
          latestMove
            ? { id: String(tick), summary: latestMove }
            : activity[0]
              ? { id: activity[0].id, summary: activity[0].summary }
              : null
        }
        now={now}
        running={officeRunning}
      />

      {error ? <p className="shrink-0 text-sm text-accent">{error}</p> : null}

      {view === "process" ? (
        <div className="whiteboard flex min-h-0 flex-1 flex-col gap-3 overflow-hidden rounded-sm p-3">
          <PipelineViz counts={counts} pulseKey={pulseKey} />
          <p className="shrink-0 text-sm text-muted">
            Reception (new) → Sales (taken) → Conference (confirmed) → Warehouse (pack → sent) → Accounting (invoice / paid).
          </p>
          <div className="pipeline-board">
            {PIPELINE_STATUSES.map((status) => {
              const column = floorOrders.filter((o) => o.status === status);
              return (
                <section key={status} className="pipeline-col">
                  <header className="pipeline-col-head">
                    <p className="text-[9px] tracking-wide text-marker uppercase">
                      {status.replaceAll("_", " ")}
                    </p>
                    <p className="num text-lg leading-none">{column.length}</p>
                  </header>
                  <div className="pipeline-col-body">
                    {column.length === 0 ? (
                      <p className="pipeline-col-empty">Empty</p>
                    ) : (
                      column.map((order) => (
                        <button
                          key={order.id}
                          type="button"
                          className={`pipeline-card ${
                            selection?.kind === "order" && selection.order.id === order.id
                              ? "pipeline-card-active"
                              : ""
                          } ${movedOrderIds.has(order.id) ? "order-chip-moved" : ""}`}
                          onClick={() =>
                            setSelection({
                              kind: "order",
                              order,
                              zone: zoneForStatus(order.status),
                              atKey: order.face?.key ?? "jim",
                            })
                          }
                        >
                          <span className="pipeline-card-top">
                            <span className="num pipeline-card-no">
                              #{formatOrderNo(order.id)}
                            </span>
                            {order.face ? <Face person={order.face} size="sm" /> : null}
                          </span>
                          <span className="pipeline-card-client">{order.client}</span>
                          <span className="pipeline-card-meta">
                            {order.who}
                            <span aria-hidden> · </span>
                            <span className="num">{formatMoney(order.totalCents)}</span>
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      ) : liveEmpty ? (
        <div className="whiteboard flex min-h-0 flex-1 flex-col items-center justify-center gap-2 rounded-sm p-6 text-center">
          <p className="font-[family-name:var(--font-serif)] text-2xl text-marker">
            Live floor is clear
          </p>
          <p className="max-w-md text-sm text-muted">
            No open live orders right now. Switch to <strong>Showcase</strong> and hit{" "}
            <strong>Run office</strong> for the presentation demo — Live stays reserved for real bot work.
          </p>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-2 lg:flex-row">
          <FloorPlan
            orders={floorOrders}
            agents={floorAgents}
            workByCast={workByCast}
            selection={selection}
            onSelect={setSelection}
            movedOrderIds={movedOrderIds}
            orderFlights={orderFlights}
            now={now}
          />
          <DeskDetail
            selection={selection}
            activity={activity}
            workByCast={workPrimary}
            workLists={workByCast}
            now={now}
          />
        </div>
      )}
    </div>
  );
}
