"use client";

import { useEffect, useMemo, useState } from "react";
import { getSupabaseBrowser } from "@/lib/supabase-browser";

type Person = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  job_title: string;
  departments: { name: string } | { name: string }[] | null;
  manager: { first_name: string; last_name: string } | { first_name: string; last_name: string }[] | null;
};

type Dept = { id: string; name: string };

function one<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export default function PeoplePage() {
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("");
  const [departments, setDepartments] = useState<Dept[]>([]);
  const [people, setPeople] = useState<Person[]>([]);

  useEffect(() => {
    async function load() {
      const db = getSupabaseBrowser();
      const [deptRes, peopleRes] = await Promise.all([
        db.from("departments").select("id, name").order("name"),
        db
          .from("employees")
          .select(
            "id, first_name, last_name, email, job_title, departments(name), manager:manager_id(first_name, last_name)",
          )
          .order("last_name"),
      ]);
      setDepartments((deptRes.data ?? []) as Dept[]);
      setPeople((peopleRes.data ?? []) as Person[]);
    }
    void load();
  }, []);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return people.filter((person) => {
      const dept = one(person.departments)?.name ?? "";
      if (department && dept !== department) return false;
      if (!needle) return true;
      return [person.first_name, person.last_name, person.email, person.job_title, dept]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [people, query, department]);

  return (
    <div className="space-y-6">
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => event.preventDefault()}
      >
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-[11px] tracking-[0.16em] text-muted uppercase">Search</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Name or title"
            className="border border-line bg-sheet px-3 py-2 outline-none focus:border-pine"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-[11px] tracking-[0.16em] text-muted uppercase">Department</span>
          <select
            value={department}
            onChange={(event) => setDepartment(event.target.value)}
            className="border border-line bg-sheet px-3 py-2 outline-none focus:border-pine"
          >
            <option value="">All</option>
            {departments.map((item) => (
              <option key={item.id} value={item.name}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
      </form>

      <table className="w-full border-y border-line text-left text-sm">
        <thead className="text-[11px] tracking-[0.16em] text-muted uppercase">
          <tr>
            <th className="py-2 font-medium">Name</th>
            <th className="py-2 font-medium">Title</th>
            <th className="hidden py-2 font-medium sm:table-cell">Department</th>
            <th className="hidden py-2 font-medium md:table-cell">Reports to</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {filtered.map((employee) => {
            const manager = one(employee.manager);
            return (
              <tr key={employee.id}>
                <td className="py-3">
                  <p>
                    {employee.first_name} {employee.last_name}
                  </p>
                  <p className="text-muted">{employee.email}</p>
                </td>
                <td className="py-3">{employee.job_title}</td>
                <td className="hidden py-3 sm:table-cell">{one(employee.departments)?.name}</td>
                <td className="hidden py-3 text-muted md:table-cell">
                  {manager ? `${manager.first_name} ${manager.last_name}` : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="text-sm text-muted">{filtered.length} people</p>
    </div>
  );
}
