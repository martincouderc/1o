import { companySummary, listOrders } from "@1o/company";
import { formatMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function LedgerPage() {
  const [summary, openOrders] = await Promise.all([
    companySummary(),
    listOrders({ status: "open" }),
  ]);

  const figures = [
    { label: "People", value: String(summary.employees) },
    { label: "Clients", value: String(summary.clients) },
    { label: "Open orders", value: String(summary.openOrders) },
    { label: "Open book", value: formatMoney(summary.openOrderTotalCents) },
  ];

  return (
    <div className="space-y-10">
      <p className="max-w-2xl text-lg leading-relaxed">
        Scranton is carrying {summary.openOrders} open{" "}
        {summary.openOrders === 1 ? "order" : "orders"}, worth{" "}
        {formatMoney(summary.openOrderTotalCents)}.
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
          <h2 className="mb-3 text-[11px] tracking-[0.16em] text-muted uppercase">Open orders</h2>
          <ul className="divide-y divide-line border-y border-line">
            {openOrders.map((order) => (
              <li key={order.id} className="flex items-baseline justify-between gap-4 py-3">
                <div>
                  <p>{order.client}</p>
                  <p className="text-sm text-muted">{order.soldBy}</p>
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
