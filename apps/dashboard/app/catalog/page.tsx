import { listProducts } from "@1o/company";
import { formatMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function CatalogPage() {
  const products = await listProducts();

  return (
    <table className="w-full border-y border-line text-left text-sm">
      <thead className="text-[11px] tracking-[0.16em] text-muted uppercase">
        <tr>
          <th className="py-2 font-medium">Paper</th>
          <th className="py-2 font-medium">SKU</th>
          <th className="py-2 font-medium">Unit</th>
          <th className="py-2 text-right font-medium">Price</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {products.map((product) => (
          <tr key={product.id}>
            <td className="py-3">{product.name}</td>
            <td className="py-3 text-muted">{product.sku}</td>
            <td className="py-3">{product.unit}</td>
            <td className="num py-3 text-right">{formatMoney(product.unitPriceCents)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
