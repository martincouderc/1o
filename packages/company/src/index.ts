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

export const ORDER_STATUSES = [
  "new",
  "taken",
  "confirmed",
  "pending_warehouse",
  "packaging",
  "pending_shipment",
  "sent",
  "invoiced",
  "paid",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

const STATUS_LABEL: Record<OrderStatus, string> = {
  new: "New",
  taken: "Taken",
  confirmed: "Confirmed",
  pending_warehouse: "Pending warehouse",
  packaging: "Packaging",
  pending_shipment: "Pending shipment",
  sent: "Sent",
  invoiced: "Invoiced",
  paid: "Paid",
  cancelled: "Cancelled",
};

export function orderStatusLabel(status: OrderStatus) {
  return STATUS_LABEL[status];
}

const RESERVING_STATUSES: readonly OrderStatus[] = [
  "confirmed",
  "pending_warehouse",
  "packaging",
  "pending_shipment",
];

export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(value);
}

export type OrderTracking = {
  carrier: string;
  trackingNumber: string;
  service: string;
  recipient: string;
  destination: string;
  estimatedDelivery: string;
  status: string;
};

export type Order = {
  id: string;
  client: string;
  soldBy: string;
  orderedOn: string;
  status: OrderStatus;
  packagingBy: string | null;
  tracking: OrderTracking | null;
  totalCents: number;
  items: OrderItem[];
};

export type InventoryRequestLine = {
  sku: string;
  quantity: number;
};

export type InventoryCheckLine = {
  sku: string;
  product: string | null;
  unit: string | null;
  requested: number;
  onHand: number;
  reserved: number;
  available: number;
  shortfall: number;
};

export type InventoryCheck = {
  canTake: boolean;
  lines: InventoryCheckLine[];
};

export type RecordOrderInput = {
  clientId: string;
  orderedOn?: string;
  lines: InventoryRequestLine[];
};

export type UpdateOrderStatusInput = {
  orderId: string;
  status: OrderStatus;
  actorEmail: string;
};

export type CreateTrackingInput = {
  orderId: string;
  actorEmail: string;
};

export type CompanySummary = {
  branches: number;
  employees: number;
  clients: number;
  products: number;
  orders: number;
  inProgressOrders: number;
  inProgressTotalCents: number;
  headcountByDepartment: { department: string; count: number }[];
};

function loadEnv() {
  try {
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
  } catch {
    // Workers have no repo .env file. Secrets are already on process.env.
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

type Place = { city: string; state: string };

type ClientPlace = {
  name: string;
  branches: Place | Place[] | null;
};

type OrderRow = {
  id: string;
  ordered_on: string;
  status: Order["status"];
  carrier: string | null;
  tracking_number: string | null;
  estimated_delivery: string | null;
  clients: ClientPlace | ClientPlace[] | null;
  seller: { first_name: string; last_name: string } | { first_name: string; last_name: string }[] | null;
  packer: { first_name: string; last_name: string } | { first_name: string; last_name: string }[] | null;
  order_items: {
    quantity: number;
    unit_price_cents: number;
    products: { name: string; sku: string; unit: string } | { name: string; sku: string; unit: string }[] | null;
  }[];
};

const CARRIER = "Dunder Haul Lines";
const CARRIER_SERVICE = "Ground";

const TRACKABLE_STATUSES: readonly OrderStatus[] = ["pending_shipment", "sent", "invoiced", "paid"];

function parcelStatus(status: OrderStatus) {
  if (status === "cancelled") return "Cancelled";
  if (status === "paid") return "Delivered";
  if (status === "pending_shipment") return "Label created";
  return "In transit";
}

function addBusinessDays(from: Date, days: number) {
  const date = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()));
  let left = days;
  while (left > 0) {
    date.setUTCDate(date.getUTCDate() + 1);
    const weekday = date.getUTCDay();
    if (weekday !== 0 && weekday !== 6) left -= 1;
  }
  return date.toISOString().slice(0, 10);
}

function transitBusinessDays(orderId: string) {
  let sum = 0;
  for (const char of orderId) sum += char.charCodeAt(0);
  return 2 + (sum % 3);
}

async function trackingNumberFor(orderId: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`dunder-haul:${orderId}`));
  const digits = [...new Uint8Array(digest)].map((byte) => String(byte % 10)).join("").slice(0, 10);
  return `DM${digits}`;
}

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

  const client = one(row.clients);
  const place = one(client?.branches);

  return {
    id: row.id,
    client: client?.name ?? "",
    soldBy: fullName(one(row.seller)) ?? "",
    orderedOn: row.ordered_on,
    status: row.status,
    packagingBy: fullName(one(row.packer)),
    tracking: row.tracking_number
      ? {
          carrier: row.carrier ?? CARRIER,
          trackingNumber: row.tracking_number,
          service: CARRIER_SERVICE,
          recipient: client?.name ?? "",
          destination: [place?.city, place?.state].filter(Boolean).join(", "),
          estimatedDelivery: row.estimated_delivery ?? "",
          status: parcelStatus(row.status),
        }
      : null,
    totalCents: items.reduce((sum, item) => sum + item.lineTotalCents, 0),
    items,
  };
}

const orderSelect =
  "id, ordered_on, status, carrier, tracking_number, estimated_delivery, clients!inner(name, branches!inner(city, state)), seller:employees!sold_by(first_name, last_name), packer:employees!packaging_by(first_name, last_name), order_items(quantity, unit_price_cents, products(name, sku, unit))";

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

type StockRow = {
  id: string;
  name: string;
  sku: string;
  unit: string;
  inventory:
    | { quantity_on_hand: number }
    | { quantity_on_hand: number }[]
    | null;
};

function requestedQuantities(lines: InventoryRequestLine[]) {
  const requested = new Map<string, number>();
  for (const line of lines) {
    const sku = line.sku.trim().toUpperCase();
    if (!sku) throw new Error("Each line needs a SKU.");
    if (!Number.isInteger(line.quantity) || line.quantity <= 0) {
      throw new Error(`Quantity for ${sku} must be a positive whole number.`);
    }
    requested.set(sku, (requested.get(sku) ?? 0) + line.quantity);
  }
  if (requested.size === 0) throw new Error("An order needs at least one line.");
  return requested;
}

export async function checkOrderInventory(lines: InventoryRequestLine[]): Promise<InventoryCheck> {
  const requested = requestedQuantities(lines);

  const [stockRows, reservedItems] = await Promise.all([
    rows(db().from("products").select("id, name, sku, unit, inventory(quantity_on_hand)")),
    rows(
      db()
        .from("order_items")
        .select("product_id, quantity, orders!inner(status)")
        .in("orders.status", [...RESERVING_STATUSES]),
    ),
  ]);

  const stock = new Map<string, { id: string; name: string; unit: string; onHand: number }>();
  for (const row of stockRows as StockRow[]) {
    stock.set(row.sku.toUpperCase(), {
      id: row.id,
      name: row.name,
      unit: row.unit,
      onHand: one(row.inventory)?.quantity_on_hand ?? 0,
    });
  }

  const reservedByProduct = new Map<string, number>();
  for (const item of reservedItems as { product_id: string; quantity: number }[]) {
    reservedByProduct.set(item.product_id, (reservedByProduct.get(item.product_id) ?? 0) + item.quantity);
  }

  const checked = [...requested.entries()].map(([sku, quantity]) => {
    const product = stock.get(sku);
    const onHand = product?.onHand ?? 0;
    const reserved = product ? (reservedByProduct.get(product.id) ?? 0) : 0;
    const available = onHand - reserved;
    return {
      sku,
      product: product?.name ?? null,
      unit: product?.unit ?? null,
      requested: quantity,
      onHand,
      reserved,
      available,
      shortfall: Math.max(0, quantity - available),
    } satisfies InventoryCheckLine;
  });

  return {
    canTake: checked.every((line) => line.product !== null && line.shortfall === 0),
    lines: checked,
  };
}

const SALES = "Sales";
const WAREHOUSE = "Warehouse";
const ACCOUNTING = "Accounting";

type ForwardStep = {
  to: OrderStatus;
  department: string;
  assign?: "seller" | "packer";
  sameSeller?: boolean;
  reserve?: boolean;
  ship?: boolean;
};

const NEXT_STATUS: Partial<Record<OrderStatus, ForwardStep>> = {
  new: { to: "taken", department: SALES, assign: "seller" },
  taken: { to: "confirmed", department: SALES, sameSeller: true, reserve: true },
  confirmed: { to: "pending_warehouse", department: SALES, sameSeller: true },
  pending_warehouse: { to: "packaging", department: WAREHOUSE, assign: "packer" },
  packaging: { to: "pending_shipment", department: WAREHOUSE },
  pending_shipment: { to: "sent", department: WAREHOUSE, ship: true },
  sent: { to: "invoiced", department: ACCOUNTING },
  invoiced: { to: "paid", department: ACCOUNTING },
};

const CANCEL_DEPARTMENT: Partial<Record<OrderStatus, string>> = {
  new: SALES,
  taken: SALES,
  confirmed: SALES,
  pending_warehouse: WAREHOUSE,
  packaging: WAREHOUSE,
  pending_shipment: WAREHOUSE,
};

function orderDate(value: string | undefined) {
  const orderedOn = value ?? new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(orderedOn)) throw new Error("orderedOn must be YYYY-MM-DD.");
  return orderedOn;
}

function stageName(status: OrderStatus) {
  return orderStatusLabel(status).toLowerCase();
}

type Staff = {
  id: string;
  name: string;
  department: string;
};

async function staffByEmail(email: string): Promise<Staff> {
  const trimmed = email.trim().toLowerCase();
  if (!trimmed) throw new Error("An employee email is required.");

  const result = await db()
    .from("employees")
    .select("id, first_name, last_name, departments!inner(name)")
    .ilike("email", trimmed)
    .maybeSingle();
  if (result.error) throw new Error(result.error.message);
  if (!result.data) throw new Error(`No employee with email ${trimmed}.`);

  const row = result.data as {
    id: string;
    first_name: string;
    last_name: string;
    departments: { name: string } | { name: string }[] | null;
  };
  return {
    id: row.id,
    name: `${row.first_name} ${row.last_name}`,
    department: one(row.departments)?.name ?? "",
  };
}

function requireDepartment(actor: Staff, department: string, action: string) {
  if (actor.department === department) return;
  throw new Error(
    `Only ${department.toLowerCase()} staff can ${action}. ${actor.name} is in ${actor.department || "no department"}.`,
  );
}

type StoredLine = {
  product_id: string;
  quantity: number;
  sku: string;
  unit: string;
};

async function storedLines(orderId: string): Promise<StoredLine[]> {
  const data = await rows(
    db().from("order_items").select("product_id, quantity, products(sku, unit)").eq("order_id", orderId),
  );
  return (data as {
    product_id: string;
    quantity: number;
    products: { sku: string; unit: string } | { sku: string; unit: string }[] | null;
  }[]).map((line) => {
    const product = one(line.products);
    return {
      product_id: line.product_id,
      quantity: line.quantity,
      sku: product?.sku ?? "unknown",
      unit: product?.unit ?? "units",
    };
  });
}

async function takeFromShelf(items: StoredLine[]) {
  const taken: { product_id: string; previous: number }[] = [];
  try {
    for (const item of items) {
      const current = await db()
        .from("inventory")
        .select("quantity_on_hand")
        .eq("product_id", item.product_id)
        .maybeSingle();
      if (current.error) throw new Error(current.error.message);
      const onHand = current.data?.quantity_on_hand ?? 0;
      if (onHand < item.quantity) {
        throw new Error(`Cannot send this order. ${item.sku} is short ${item.quantity - onHand} ${item.unit}.`);
      }
      const updated = await db()
        .from("inventory")
        .update({ quantity_on_hand: onHand - item.quantity })
        .eq("product_id", item.product_id)
        .eq("quantity_on_hand", onHand)
        .select("product_id");
      if (updated.error) throw new Error(updated.error.message);
      if (!updated.data?.length) throw new Error("Warehouse stock changed. Read the order again and retry.");
      taken.push({ product_id: item.product_id, previous: onHand });
    }
  } catch (error) {
    for (const row of taken) {
      await db().from("inventory").update({ quantity_on_hand: row.previous }).eq("product_id", row.product_id);
    }
    throw error;
  }
  return taken;
}

async function restoreShelf(taken: { product_id: string; previous: number }[]) {
  for (const row of taken) {
    await db().from("inventory").update({ quantity_on_hand: row.previous }).eq("product_id", row.product_id);
  }
}

export async function recordOrder(input: RecordOrderInput): Promise<Order> {
  const clientResult = await db().from("clients").select("id").eq("id", input.clientId).maybeSingle();
  if (clientResult.error) throw new Error(clientResult.error.message);
  if (!clientResult.data) throw new Error(`No client with id ${input.clientId}.`);

  const requested = requestedQuantities(input.lines);
  const products = await listProducts();
  const productBySku = new Map(products.map((product) => [product.sku.toUpperCase(), product]));
  const items = [...requested.entries()].map(([sku, quantity]) => {
    const product = productBySku.get(sku);
    if (!product) throw new Error(`${sku} is not in the catalog.`);
    return {
      product_id: product.id,
      quantity,
      unit_price_cents: product.unitPriceCents,
    };
  });

  const orderResult = await db()
    .from("orders")
    .insert({
      client_id: input.clientId,
      sold_by: null,
      ordered_on: orderDate(input.orderedOn),
      status: "new",
    })
    .select("id")
    .single();
  if (orderResult.error) throw new Error(orderResult.error.message);

  const itemResult = await db()
    .from("order_items")
    .insert(items.map((item) => ({ ...item, order_id: orderResult.data.id })));
  if (itemResult.error) {
    await db().from("orders").delete().eq("id", orderResult.data.id);
    throw new Error(itemResult.error.message);
  }

  const order = await getOrder(orderResult.data.id);
  if (!order) throw new Error("Order was saved but could not be read back.");
  return order;
}

type OrderGate = {
  id: string;
  status: OrderStatus;
  sold_by: string | null;
};

async function loadOrderGate(orderId: string): Promise<OrderGate> {
  const result = await db().from("orders").select("id, status, sold_by").eq("id", orderId).maybeSingle();
  if (result.error) throw new Error(result.error.message);
  if (!result.data) throw new Error(`No order with id ${orderId}.`);
  const row = result.data as OrderGate;
  if (!isOrderStatus(row.status)) throw new Error(`Order ${orderId} has an unknown status.`);
  return row;
}

export async function updateOrderStatus(input: UpdateOrderStatusInput): Promise<Order> {
  const orderId = input.orderId.trim();
  if (!orderId) throw new Error("An order id is required.");
  if (!isOrderStatus(input.status)) throw new Error(`Unknown status ${input.status}.`);

  const actor = await staffByEmail(input.actorEmail);
  const current = await loadOrderGate(orderId);
  const to = input.status;

  if (current.status === to) throw new Error(`This order is already ${stageName(to)}.`);
  if (current.status === "paid") throw new Error("This order is already paid.");
  if (current.status === "cancelled") throw new Error("This order was cancelled.");

  const patch: { status: OrderStatus; sold_by?: string; packaging_by?: string } = { status: to };
  let shipped: { product_id: string; previous: number }[] | null = null;

  if (to === "cancelled") {
    const department = CANCEL_DEPARTMENT[current.status];
    if (!department) throw new Error(`A ${stageName(current.status)} order cannot be cancelled.`);
    requireDepartment(actor, department, "cancel this order");
    if ((current.status === "taken" || current.status === "confirmed") && current.sold_by !== actor.id) {
      throw new Error("Only the salesperson who took this order can cancel it.");
    }
  } else {
    const step = NEXT_STATUS[current.status];
    if (!step || step.to !== to) {
      const next = step ? stageName(step.to) : null;
      throw new Error(
        next
          ? `This order is ${stageName(current.status)}. The next status is ${next}.`
          : `A ${stageName(current.status)} order does not move forward.`,
      );
    }
    requireDepartment(actor, step.department, `mark an order ${stageName(step.to)}`);
    if (step.sameSeller && current.sold_by !== actor.id) {
      throw new Error(`Only the salesperson who took this order can mark it ${stageName(step.to)}.`);
    }
    if (step.assign === "seller") patch.sold_by = actor.id;
    if (step.assign === "packer") patch.packaging_by = actor.id;
    if (step.reserve) {
      const lines = await storedLines(orderId);
      const inventory = await checkOrderInventory(lines.map((line) => ({ sku: line.sku, quantity: line.quantity })));
      if (!inventory.canTake) {
        const problems = inventory.lines
          .filter((line) => line.product === null || line.shortfall > 0)
          .map((line) =>
            line.product === null
              ? `${line.sku} is not in the catalog`
              : `${line.sku} is short ${line.shortfall} ${line.unit ?? "units"}`,
          );
        throw new Error(`Cannot confirm this order. ${problems.join("; ")}.`);
      }
    }
    if (step.ship) shipped = await takeFromShelf(await storedLines(orderId));
  }

  try {
    const update = await db()
      .from("orders")
      .update(patch)
      .eq("id", orderId)
      .eq("status", current.status)
      .select("id");
    if (update.error) throw new Error(update.error.message);
    if (!update.data?.length) throw new Error("This order changed. Read it again and retry.");
  } catch (error) {
    if (shipped) await restoreShelf(shipped);
    throw error;
  }

  const order = await getOrder(orderId);
  if (!order) throw new Error("Order was updated but could not be read back.");
  return order;
}

export async function createTracking(input: CreateTrackingInput): Promise<Order> {
  const orderId = input.orderId.trim();
  if (!orderId) throw new Error("An order id is required.");

  const actor = await staffByEmail(input.actorEmail);
  requireDepartment(actor, WAREHOUSE, "book tracking");

  const current = await getOrder(orderId);
  if (!current) throw new Error(`No order with id ${orderId}.`);
  if (current.tracking) return current;
  if (current.status === "cancelled") throw new Error("This order was cancelled.");
  if (!TRACKABLE_STATUSES.includes(current.status)) {
    throw new Error(`This order is ${stageName(current.status)}. Book tracking once it is pending shipment.`);
  }

  const update = await db()
    .from("orders")
    .update({
      carrier: CARRIER,
      tracking_number: await trackingNumberFor(orderId),
      estimated_delivery: addBusinessDays(new Date(), transitBusinessDays(orderId)),
    })
    .eq("id", orderId)
    .eq("status", current.status)
    .is("tracking_number", null)
    .select("id");
  if (update.error) throw new Error(update.error.message);

  const order = await getOrder(orderId);
  if (order?.tracking) return order;
  if (!update.data?.length) throw new Error("This order changed. Read it again and retry.");
  throw new Error("Tracking was saved but could not be read back.");
}

export async function companySummary(): Promise<CompanySummary> {
  const [branches, employees, clients, products, orders] = await Promise.all([
    listBranches(),
    listEmployees(),
    listClients(),
    listProducts(),
    listOrders(),
  ]);

  const inProgress = orders.filter((order) => order.status !== "paid" && order.status !== "cancelled");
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
    inProgressOrders: inProgress.length,
    inProgressTotalCents: inProgress.reduce((sum, order) => sum + order.totalCents, 0),
    headcountByDepartment: [...counts.entries()]
      .map(([department, count]) => ({ department, count }))
      .sort((a, b) => b.count - a.count || a.department.localeCompare(b.department)),
  };
}
