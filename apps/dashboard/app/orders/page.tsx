import { isOrderStatus, listOrders, ORDER_STATUSES, orderStatusLabel } from "@1o/company";
import { formatDate, formatMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

const statuses = ["", ...ORDER_STATUSES] as const;

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const status = params.status && isOrderStatus(params.status) ? params.status : undefined;
  const orders = await listOrders(status ? { status } : undefined);

  return (
    <div className="space-y-8">
      <form className="flex flex-wrap gap-2" action="/orders">
        {statuses.map((value) => {
          const active = (status ?? "") === value;
          return (
            <button
              key={value || "all"}
              type="submit"
              name="status"
              value={value}
              className={
                active
                  ? "bg-pine px-3 py-1.5 text-sm text-sheet"
                  : "border border-line bg-sheet px-3 py-1.5 text-sm text-ink"
              }
            >
              {value ? orderStatusLabel(value) : "All"}
            </button>
          );
        })}
      </form>

      <div className="space-y-8">
        {orders.length === 0 ? <p className="text-muted">No orders.</p> : null}
        {orders.map((order) => (
          <article key={order.id} className="border-t border-line pt-4">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <h2 className="text-xl">{order.client}</h2>
                <p className="text-sm text-muted">
                  {[
                    order.soldBy || "No salesperson",
                    formatDate(order.orderedOn),
                    order.status === "packaging" && order.packagingBy ? `${order.packagingBy} is packaging` : "",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <div className="text-right">
                <p
                  className={
                    order.status === "cancelled" ? "text-rust" : order.status === "paid" ? "text-moss" : "text-pine"
                  }
                >
                  {orderStatusLabel(order.status)}
                </p>
                <p className="num text-lg">{formatMoney(order.totalCents)}</p>
              </div>
            </div>
            <ul className="mt-3 divide-y divide-line">
              {order.items.map((item) => (
                <li key={item.sku} className="flex items-baseline justify-between gap-4 py-2 text-sm">
                  <span>
                    <span className="num">{item.quantity}</span> {item.unit} · {item.product}
                  </span>
                  <span className="num text-muted">{formatMoney(item.lineTotalCents)}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </div>
  );
}
