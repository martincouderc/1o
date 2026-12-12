"use client";

import { useEffect, useMemo, useState } from "react";
import { Face } from "@/components/face";
import { PageShell } from "@/components/page-shell";
import { castForPerson } from "@/lib/cast";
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
    <PageShell
      kicker="Scranton branch"
      title="People"
      count={`${filtered.length}`}
      actions={
        <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => e.preventDefault()}>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name or title"
            className="board-input w-44 sm:w-56"
          />
          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="board-input"
          >
            <option value="">All departments</option>
            {departments.map((item) => (
              <option key={item.id} value={item.name}>
                {item.name}
              </option>
            ))}
          </select>
        </form>
      }
    >
      <table className="board-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Title</th>
            <th className="hidden sm:table-cell">Department</th>
            <th className="hidden md:table-cell">Reports to</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((employee) => {
            const manager = one(employee.manager);
            const face = castForPerson(`${employee.first_name} ${employee.last_name}`);
            return (
              <tr key={employee.id}>
                <td>
                  <div className="flex items-center gap-2.5">
                    <Face person={face} size="sm" />
                    <div>
                      <p className="font-medium">
                        {employee.first_name} {employee.last_name}
                      </p>
                      <p className="text-xs text-muted">{employee.email}</p>
                    </div>
                  </div>
                </td>
                <td>{employee.job_title}</td>
                <td className="hidden sm:table-cell">{one(employee.departments)?.name}</td>
                <td className="hidden text-muted md:table-cell">
                  {manager ? `${manager.first_name} ${manager.last_name}` : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </PageShell>
  );
}
