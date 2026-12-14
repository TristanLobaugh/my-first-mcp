import http from "node:http";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";

// Factory function: creates a fresh McpServer instance per stateless HTTP request
function createMcpServer(): McpServer {
  const server = new McpServer({
    name: "react-dev-helper-http",
    version: "1.0.0",
  });

  server.registerTool(
    "check_component_status",
    {
      title: "Check Component Status",
      description: "Checks the migration status of a React UI component",
      inputSchema: {
        componentName: z.string().describe("Name of the React component, e.g., Button"),
      },
    },
    async ({ componentName }) => {
      const mockStatus =
        componentName.toLowerCase() === "button"
          ? "Migrated to Tailwind v4 + Radix primitives"
          : "Legacy CSS Modules (needs migration)";

      return {
        content: [
          {
            type: "text",
            text: `${componentName}: ${mockStatus}`,
          },
        ],
      };
    }
  );

  return server;
}

const PORT = 3000;

const httpServer = http.createServer(async (req, res) => {
  // 1. Only handle requests to the /mcp endpoint
  if (req.url !== "/mcp") {
    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Not found. Use /mcp" }));
    return;
  }

  // 2. Reject legacy GET/DELETE session streams (2026 stateless HTTP pattern)
  if (req.method !== "POST") {
    res.writeHead(405, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Method not allowed. Use POST /mcp" }));
    return;
  }

  // 3. Create a stateless StreamableHTTP transport (omitting sessionIdGenerator enables stateless mode)
  const transport = new StreamableHTTPServerTransport({});

  const server = createMcpServer();

  // 4. Clean up both server and transport once the HTTP response finishes
  res.on("close", () => {
    transport.close();
    server.close();
  });

  await server.connect(transport);
  await transport.handleRequest(req, res);
});

httpServer.listen(PORT, () => {
  console.log(`Stateless StreamableHTTP MCP server listening on http://localhost:${PORT}/mcp`);
});
