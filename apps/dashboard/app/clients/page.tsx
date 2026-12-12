"use client";

import { useEffect, useState } from "react";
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
    <table className="w-full border-y border-line text-left text-sm">
      <thead className="text-[11px] tracking-[0.16em] text-muted uppercase">
        <tr>
          <th className="py-2 font-medium">Client</th>
          <th className="py-2 font-medium">Branch</th>
          <th className="py-2 font-medium">Account owner</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {clients.map((client) => {
          const owner = one(client.owner);
          return (
            <tr key={client.id}>
              <td className="py-3">{client.name}</td>
              <td className="py-3">{one(client.branches)?.name}</td>
              <td className="py-3 text-muted">
                {owner ? `${owner.first_name} ${owner.last_name}` : "—"}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
