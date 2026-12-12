import { listClients } from "@1o/company";

export const dynamic = "force-dynamic";

export default async function ClientsPage() {
  const clients = await listClients();

  return (
    <table className="w-full border-y border-line text-left text-sm">
      <thead className="text-[11px] tracking-[0.16em] text-muted uppercase">
        <tr>
          <th className="py-2 font-medium">Client</th>
          <th className="py-2 font-medium">Branch</th>
          <th className="py-2 font-medium">Account owner</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {clients.map((client) => (
          <tr key={client.id}>
            <td className="py-3">{client.name}</td>
            <td className="py-3">{client.branch}</td>
            <td className="py-3 text-muted">{client.accountOwner}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
