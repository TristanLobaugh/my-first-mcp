import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({
  name: "react-dev-helper",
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

server.registerResource(
  "coding-standards",
  "standards://react/guidelines",
  {
    title: "React Coding Standards",
    description: "Team guidelines for React and TypeScript components",
    mimeType: "text/markdown",
  },
  async (uri) => ({
    contents: [
      {
        uri: uri.href,
        mimeType: "text/markdown",
        text: "# React Standards\n- Use functional components with TypeScript interfaces.\n- Prefer composition over complex prop drilling.",
      },
    ],
  })
);

// 3. Register a Prompt (User-controlled workflow template)
server.registerPrompt(
  "review_react_component",
  {
    title: "Review React Component",
    description: "Generates a code-review checklist for a React component",
    argsSchema: {
      componentName: z.string().describe("Name of the component to review"),
    },
  },
  ({ componentName }) => ({
    messages: [
      {
        role: "user",
        content: {
          type: "text",
          text: `Please review the React component "${componentName}" against our coding standards: check TypeScript prop interfaces, accessibility (ARIA), and unnecessary re-renders.`,
        },
      },
    ],
  })
);


async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  console.error("Server error:", error);
  process.exit(1);
});
