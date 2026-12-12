"use client";

import { useEffect, useState } from "react";
import { PageShell } from "@/components/page-shell";
import { getSupabaseBrowser } from "@/lib/supabase-browser";

type ClientRow = {
  id: string;
  name: string;
  branches: { name: string } | { name: string }[] | null;
  owner: { first_name: string; last_name: string } | { first_name: string; last_name: string }[] | null;
};

function one<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export default function ClientsPage() {
  const [clients, setClients] = useState<ClientRow[]>([]);

  useEffect(() => {
    async function load() {
      const db = getSupabaseBrowser();
      const { data } = await db
        .from("clients")
        .select("id, name, branches(name), owner:employees!account_owner_id(first_name, last_name)")
        .order("name");
      setClients((data ?? []) as ClientRow[]);
    }
    void load();
  }, []);

  return (
    <PageShell kicker="Accounts" title="Clients" count={`${clients.length}`}>
      <table className="board-table">
        <thead>
          <tr>
            <th>Client</th>
            <th>Branch</th>
            <th>Account owner</th>
          </tr>
        </thead>
        <tbody>
          {clients.map((client) => {
            const owner = one(client.owner);
            return (
              <tr key={client.id}>
                <td className="font-medium">{client.name}</td>
                <td>{one(client.branches)?.name}</td>
                <td className="text-muted">
                  {owner ? `${owner.first_name} ${owner.last_name}` : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </PageShell>
  );
}
