import { listDepartments, listEmployees } from "@1o/company";

export const dynamic = "force-dynamic";

export default async function PeoplePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; department?: string }>;
}) {
  const params = await searchParams;
  const query = params.q ?? "";
  const department = params.department ?? "";
  const [departments, employees] = await Promise.all([
    listDepartments(),
    listEmployees({
      query: query || undefined,
      department: department || undefined,
    }),
  ]);

  return (
    <div className="space-y-6">
      <form className="flex flex-wrap items-end gap-3" action="/people">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-[11px] tracking-[0.16em] text-muted uppercase">Search</span>
          <input
            name="q"
            defaultValue={query}
            placeholder="Name or title"
            className="border border-line bg-sheet px-3 py-2 outline-none focus:border-pine"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-[11px] tracking-[0.16em] text-muted uppercase">Department</span>
          <select
            name="department"
            defaultValue={department}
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
        <button type="submit" className="bg-pine px-4 py-2 text-sm text-sheet">
          Filter
        </button>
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
          {employees.map((employee) => (
            <tr key={employee.id}>
              <td className="py-3">
                <p>
                  {employee.firstName} {employee.lastName}
                </p>
                <p className="text-muted">{employee.email}</p>
              </td>
              <td className="py-3">{employee.jobTitle}</td>
              <td className="hidden py-3 sm:table-cell">{employee.department}</td>
              <td className="hidden py-3 text-muted md:table-cell">{employee.manager ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-sm text-muted">{employees.length} people</p>
    </div>
  );
}
