import {
  checkOrderInventory,
  companySummary,
  createTracking,
  getOrder,
  isOrderStatus,
  listBranches,
  listClients,
  listEmployees,
  listOrders,
  listProducts,
  ORDER_STATUSES,
  recordOrder,
  updateOrderStatus,
} from "@1o/company";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

function ok(data: unknown) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
  };
}

function fail(error: unknown) {
  const message = error instanceof Error ? error.message : "Unknown error";
  return {
    isError: true,
    content: [{ type: "text" as const, text: message }],
  };
}

export function registerCompanyTools(server: McpServer) {
  server.registerTool(
    "company_summary",
    {
      description: "Counts for the Dunder Mifflin company: branches, staff, clients, products, and orders still in progress.",
      inputSchema: z.object({}),
    },
    async () => {
      try {
        return ok(await companySummary());
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    "list_branches",
    {
      description: "List Dunder Mifflin branches.",
      inputSchema: z.object({}),
    },
    async () => {
      try {
        return ok(await listBranches());
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    "list_employees",
    {
      description: "List Dunder Mifflin employees. Filter by branch name, department name, or a name/title search.",
      inputSchema: z.object({
        branch: z.string().optional().describe("Branch name, such as Scranton"),
        department: z.string().optional().describe("Department name, such as Sales"),
        query: z.string().optional().describe("Match against name, email, or job title"),
      }),
    },
    async (input) => {
      try {
        return ok(await listEmployees(input));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    "list_clients",
    {
      description: "List Dunder Mifflin clients and the salesperson who owns each account.",
      inputSchema: z.object({}),
    },
    async () => {
      try {
        return ok(await listClients());
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    "list_products",
    {
      description: "List the paper catalog: name, SKU, unit, and price in cents.",
      inputSchema: z.object({}),
    },
    async () => {
      try {
        return ok(await listProducts());
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    "list_orders",
    {
      description: "List paper orders with line items and totals. Optionally filter by status.",
      inputSchema: z.object({
        status: z.enum(ORDER_STATUSES).optional(),
      }),
    },
    async ({ status }) => {
      try {
        return ok(await listOrders(status && isOrderStatus(status) ? { status } : undefined));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    "check_order_inventory",
    {
      description:
        "Check whether warehouse stock can cover a proposed order. Availability is quantity on hand minus units reserved by orders that are confirmed through pending shipment. Returns canTake and the shortfall on each line. Use product SKUs from list_products.",
      inputSchema: z.object({
        lines: z
          .array(
            z.object({
              sku: z.string().describe("Product SKU, such as DM-REAM-20"),
              quantity: z.number().int().positive().describe("Units requested"),
            }),
          )
          .min(1)
          .describe("Proposed order lines"),
      }),
    },
    async ({ lines }) => {
      try {
        return ok(await checkOrderInventory(lines));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    "record_order",
    {
      description:
        "Record a new order for a client. It has no salesperson yet and does not reserve stock. Saving it wakes the sales agent, including demo orders. Pass the client id from list_clients and line items by SKU.",
      inputSchema: z.object({
        clientId: z.string().describe("Client UUID from list_clients"),
        orderedOn: z.string().optional().describe("Order date as YYYY-MM-DD. Defaults to today."),
        lines: z
          .array(
            z.object({
              sku: z.string().describe("Product SKU, such as DM-REAM-20"),
              quantity: z.number().int().positive().describe("Units requested"),
            }),
          )
          .min(1)
          .describe("Order lines"),
      }),
    },
    async (input) => {
      try {
        return ok(await recordOrder(input));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    "update_order_status",
    {
      description:
        "Move an order to its next status, or cancel it before it is sent. Sequence: new, taken, confirmed, pending warehouse, packaging, pending shipment, sent, invoiced, paid. Sales takes, confirms, and hands it to the warehouse; the salesperson who took it must confirm and hand it off, and confirming reserves stock. Handing it to the warehouse wakes the warehouse agent. Warehouse packages, marks it pending shipment, and sends it; sending removes the units from the shelf. Accounting invoices it and marks it paid. Cancel before send is done by the department that currently holds the order.",
      inputSchema: z.object({
        orderId: z.string().describe("Order UUID"),
        status: z
          .enum(ORDER_STATUSES)
          .describe("The next status, or cancelled. New is only for record_order."),
        actorEmail: z.string().describe("Email of the employee making the change"),
      }),
    },
    async (input) => {
      try {
        return ok(await updateOrderStatus(input));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    "start_packaging",
    {
      description:
        "Say a warehouse employee is starting to package an order. The order must be pending warehouse. Its status becomes packaging, and that employee is recorded as the packer.",
      inputSchema: z.object({
        orderId: z.string().describe("Order UUID"),
        actorEmail: z.string().describe("Email of the warehouse employee starting the packaging"),
      }),
    },
    async ({ orderId, actorEmail }) => {
      try {
        return ok(await updateOrderStatus({ orderId, actorEmail, status: "packaging" }));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    "create_tracking",
    {
      description:
        "Book a Dunder Haul Lines tracking number for a packed order. Dunder Haul Lines is a fake parcel carrier. The order must be pending shipment, sent, invoiced, or paid. Returns the tracking number, the client's city and state, and an estimated delivery date. Calling it again returns the same number.",
      inputSchema: z.object({
        orderId: z.string().describe("Order UUID"),
        actorEmail: z.string().describe("Email of the warehouse employee booking the tracking"),
      }),
    },
    async ({ orderId, actorEmail }) => {
      try {
        return ok(await createTracking({ orderId, actorEmail }));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    "get_order",
    {
      description: "Get one Dunder Mifflin order by id, including line items.",
      inputSchema: z.object({
        id: z.string().describe("Order UUID"),
      }),
    },
    async ({ id }) => {
      try {
        const order = await getOrder(id);
        if (!order) return fail(new Error(`No order with id ${id}`));
        return ok(order);
      } catch (error) {
        return fail(error);
      }
    },
  );
}
