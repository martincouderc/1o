import { companySummary, listOrders, orderStatusLabel } from "@1o/company";
import { formatMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function LedgerPage() {
  const [summary, orders] = await Promise.all([companySummary(), listOrders()]);
  const inProgress = orders.filter((order) => order.status !== "paid" && order.status !== "cancelled");

  const figures = [
    { label: "People", value: String(summary.employees) },
    { label: "Clients", value: String(summary.clients) },
    { label: "In progress", value: String(summary.inProgressOrders) },
    { label: "Value", value: formatMoney(summary.inProgressTotalCents) },
  ];

  return (
    <div className="space-y-10">
      <p className="max-w-2xl text-lg leading-relaxed">
        Scranton has {summary.inProgressOrders}{" "}
        {summary.inProgressOrders === 1 ? "order" : "orders"} in progress, worth{" "}
        {formatMoney(summary.inProgressTotalCents)}.
      </p>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-line bg-line sm:grid-cols-4">
        {figures.map((figure) => (
          <div key={figure.label} className="bg-sheet px-4 py-5">
            <dt className="text-[11px] tracking-[0.16em] text-muted uppercase">{figure.label}</dt>
            <dd className="num mt-2 text-2xl text-ink">{figure.value}</dd>
          </div>
        ))}
      </dl>

      <section className="grid gap-10 lg:grid-cols-2">
        <div>
          <h2 className="mb-3 text-[11px] tracking-[0.16em] text-muted uppercase">In progress</h2>
          <ul className="divide-y divide-line border-y border-line">
            {inProgress.map((order) => (
              <li key={order.id} className="flex items-baseline justify-between gap-4 py-3">
                <div>
                  <p>{order.client}</p>
                  <p className="text-sm text-muted">
                    {[order.soldBy || "No salesperson", orderStatusLabel(order.status)].join(" · ")}
                  </p>
                </div>
                <p className="num">{formatMoney(order.totalCents)}</p>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="mb-3 text-[11px] tracking-[0.16em] text-muted uppercase">Headcount</h2>
          <ul className="divide-y divide-line border-y border-line">
            {summary.headcountByDepartment.map((row) => (
              <li key={row.department} className="flex items-baseline justify-between py-3">
                <span>{row.department}</span>
                <span className="num text-muted">{row.count}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
