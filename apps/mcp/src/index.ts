import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  companySummary,
  getOrder,
  isOrderStatus,
  listBranches,
  listClients,
  listEmployees,
  listOrders,
  listProducts,
} from "@1o/company";
import { z } from "zod";

const server = new McpServer({
  name: "dunder-mifflin",
  version: "0.1.0",
});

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

server.registerTool(
  "company_summary",
  {
    description: "Counts for the Dunder Mifflin company: branches, staff, clients, products, and open orders.",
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
      status: z.enum(["open", "fulfilled", "cancelled"]).optional(),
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

const transport = new StdioServerTransport();
await server.connect(transport);
