import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerCompanyTools } from "./tools.js";

const server = new McpServer({
  name: "dunder-mifflin",
  version: "0.1.0",
});

registerCompanyTools(server);

const transport = new StdioServerTransport();
await server.connect(transport);
