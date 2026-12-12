import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config } from "dotenv";

loadEnv();

export type Branch = {
  id: string;
  name: string;
  city: string;
  state: string;
};

export type Department = {
  id: string;
  name: string;
};

export type Employee = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  jobTitle: string;
  hiredOn: string;
  branch: string;
  city: string;
  state: string;
  department: string;
  manager: string | null;
};

export type Client = {
  id: string;
  name: string;
  branch: string;
  accountOwner: string;
};

export type Product = {
  id: string;
  name: string;
  sku: string;
  unit: string;
  unitPriceCents: number;
};

export type OrderItem = {
  product: string;
  sku: string;
  unit: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
};

export type Order = {
  id: string;
  client: string;
  soldBy: string;
  orderedOn: string;
  status: "open" | "fulfilled" | "cancelled";
  totalCents: number;
  items: OrderItem[];
};

export type CompanySummary = {
  branches: number;
  employees: number;
  clients: number;
  products: number;
  orders: number;
  openOrders: number;
  openOrderTotalCents: number;
  headcountByDepartment: { department: string; count: number }[];
};

const ORDER_STATUSES = ["open", "fulfilled", "cancelled"] as const;

export function isOrderStatus(value: string): value is Order["status"] {
  return (ORDER_STATUSES as readonly string[]).includes(value);
}

function loadEnv() {
  const starts = [process.cwd()];
  try {
    starts.push(dirname(fileURLToPath(import.meta.url)));
  } catch {
    // Bundlers may not provide a file URL. cwd is enough.
  }

  for (const start of starts) {
    let dir = start;
    for (let i = 0; i < 6; i += 1) {
      const file = resolve(dir, ".env");
      if (existsSync(file)) {
        config({ path: file, quiet: true });
        return;
      }
      const parent = resolve(dir, "..");
      if (parent === dir) break;
      dir = parent;
    }
  }
}

function required(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing ${name}. Add it to the repo root .env file.`);
  }
  return value;
}

let client: SupabaseClient | undefined;

function db() {
  if (!client) {
    client = createClient(required("SUPABASE_URL"), required("SUPABASE_SECRET_KEY"), {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

function one<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

function fullName(person: { first_name: string; last_name: string } | null) {
  return person ? `${person.first_name} ${person.last_name}` : null;
}

async function rows<T>(query: PromiseLike<{ data: T[] | null; error: { message: string } | null }>) {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function listBranches(): Promise<Branch[]> {
  const data = await rows(
    db().from("branches").select("id, name, city, state").order("name"),
  );
  return data as Branch[];
}

export async function listDepartments(): Promise<Department[]> {
  const data = await rows(db().from("departments").select("id, name").order("name"));
  return data as Department[];
}

export async function listEmployees(filter?: {
  branch?: string;
  department?: string;
  query?: string;
}): Promise<Employee[]> {
  let query = db()
    .from("employees")
    .select(
      "id, first_name, last_name, email, job_title, hired_on, branches!inner(name, city, state), departments!inner(name), manager:manager_id(first_name, last_name)",
    )
    .order("last_name");

  if (filter?.branch) query = query.eq("branches.name", filter.branch);
  if (filter?.department) query = query.eq("departments.name", filter.department);

  const data = await rows(query);
  const needle = filter?.query?.trim().toLowerCase();

  return data
    .map((row) => {
      const branch = one(row.branches);
      const department = one(row.departments);
      const manager = one(row.manager);
      return {
        id: row.id,
        firstName: row.first_name,
        lastName: row.last_name,
        email: row.email,
        jobTitle: row.job_title,
        hiredOn: row.hired_on,
        branch: branch?.name ?? "",
        city: branch?.city ?? "",
        state: branch?.state ?? "",
        department: department?.name ?? "",
        manager: fullName(manager),
      } satisfies Employee;
    })
    .filter((employee) => {
      if (!needle) return true;
      return [employee.firstName, employee.lastName, employee.email, employee.jobTitle, employee.department]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
}

export async function listClients(): Promise<Client[]> {
  const data = await rows(
    db()
      .from("clients")
      .select("id, name, branches!inner(name), owner:employees!account_owner_id(first_name, last_name)")
      .order("name"),
  );

  return data.map((row) => ({
    id: row.id,
    name: row.name,
    branch: one(row.branches)?.name ?? "",
    accountOwner: fullName(one(row.owner)) ?? "",
  }));
}

export async function listProducts(): Promise<Product[]> {
  const data = await rows(
    db().from("products").select("id, name, sku, unit, unit_price_cents").order("name"),
  );
  return data.map((row) => ({
    id: row.id,
    name: row.name,
    sku: row.sku,
    unit: row.unit,
    unitPriceCents: row.unit_price_cents,
  }));
}

type OrderRow = {
  id: string;
  ordered_on: string;
  status: Order["status"];
  clients: { name: string } | { name: string }[] | null;
  seller: { first_name: string; last_name: string } | { first_name: string; last_name: string }[] | null;
  order_items: {
    quantity: number;
    unit_price_cents: number;
    products: { name: string; sku: string; unit: string } | { name: string; sku: string; unit: string }[] | null;
  }[];
};

function mapOrder(row: OrderRow): Order {
  const items = (row.order_items ?? []).map((item) => {
    const product = one(item.products);
    return {
      product: product?.name ?? "",
      sku: product?.sku ?? "",
      unit: product?.unit ?? "",
      quantity: item.quantity,
      unitPriceCents: item.unit_price_cents,
      lineTotalCents: item.quantity * item.unit_price_cents,
    };
  });

  return {
    id: row.id,
    client: one(row.clients)?.name ?? "",
    soldBy: fullName(one(row.seller)) ?? "",
    orderedOn: row.ordered_on,
    status: row.status,
    totalCents: items.reduce((sum, item) => sum + item.lineTotalCents, 0),
    items,
  };
}

const orderSelect =
  "id, ordered_on, status, clients!inner(name), seller:employees!sold_by(first_name, last_name), order_items(quantity, unit_price_cents, products(name, sku, unit))";

export async function listOrders(filter?: { status?: Order["status"] }): Promise<Order[]> {
  let query = db().from("orders").select(orderSelect).order("ordered_on", { ascending: false });
  if (filter?.status) query = query.eq("status", filter.status);
  const data = await rows(query);
  return (data as OrderRow[]).map(mapOrder);
}

export async function getOrder(id: string): Promise<Order | null> {
  const { data, error } = await db().from("orders").select(orderSelect).eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapOrder(data as OrderRow) : null;
}

export async function companySummary(): Promise<CompanySummary> {
  const [branches, employees, clients, products, orders] = await Promise.all([
    listBranches(),
    listEmployees(),
    listClients(),
    listProducts(),
    listOrders(),
  ]);

  const open = orders.filter((order) => order.status === "open");
  const counts = new Map<string, number>();
  for (const employee of employees) {
    counts.set(employee.department, (counts.get(employee.department) ?? 0) + 1);
  }

  return {
    branches: branches.length,
    employees: employees.length,
    clients: clients.length,
    products: products.length,
    orders: orders.length,
    openOrders: open.length,
    openOrderTotalCents: open.reduce((sum, order) => sum + order.totalCents, 0),
    headcountByDepartment: [...counts.entries()]
      .map(([department, count]) => ({ department, count }))
      .sort((a, b) => b.count - a.count || a.department.localeCompare(b.department)),
  };
}
