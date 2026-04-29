import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getHealthStatus } from "./health.js";
import type { Logger } from "./logger.js";
import { SPLUNK_USAGE_PROMPT } from "./prompts.js";
import { SplunkApiError, SplunkClient } from "./splunk-client.js";
import type { ServerConfig, SplunkEntitySummary, SplunkSearchResponse, SplunkToolResult } from "./types.js";

const positiveInt = z.number().int().min(0).max(1000);

export function createServer(config: ServerConfig, client: SplunkClient, logger: Logger): McpServer {
  const server = new McpServer({
    name: config.serverName,
    version: config.serverVersion,
  });

  server.tool(
    "health_check",
    "Report server health and whether Splunk connection settings are present.",
    { verbose: z.boolean().optional() },
    async ({ verbose }) => {
      const health = getHealthStatus(config);
      logger.debug("Health tool invoked", { verbose: Boolean(verbose) });

      return {
        content: [
          {
            type: "text",
            text: verbose
              ? JSON.stringify(health, null, 2)
              : `Splunk MCP server is healthy (version ${health.version}). Splunk configured: ${health.splunkConfigured ? "yes" : "no"}.`,
          },
        ],
        structuredContent: health as unknown as Record<string, unknown>,
      };
    },
  );

  server.tool(
    "splunk_search",
    "Execute a Splunk search query and return normalized result rows.",
    {
      query: z.string().min(1),
      earliestTime: z.string().optional(),
      latestTime: z.string().optional(),
      execMode: z.enum(["blocking", "oneshot", "normal"]).optional(),
      timeoutSeconds: z.number().int().min(1).max(600).optional(),
      preview: z.boolean().optional(),
      count: positiveInt.optional(),
      offset: positiveInt.optional(),
    },
    wrapTool(async (args) => toToolResult(await client.runSearch(args), "search")),
  );

  server.tool(
    "splunk_list_indexes",
    "List Splunk indexes with pagination.",
    { count: positiveInt.optional(), offset: positiveInt.optional() },
    wrapTool(async (args) => toToolResult(await client.listIndexes(args), "indexes")),
  );

  server.tool(
    "splunk_list_saved_searches",
    "List saved searches from the configured Splunk namespace.",
    { count: positiveInt.optional(), offset: positiveInt.optional() },
    wrapTool(async (args) => toToolResult(await client.listSavedSearches(args), "saved_searches")),
  );

  server.tool(
    "splunk_list_apps",
    "List locally installed Splunk apps.",
    { count: positiveInt.optional(), offset: positiveInt.optional() },
    wrapTool(async (args) => toToolResult(await client.listApps(args), "apps")),
  );

  server.registerPrompt(
    "splunk_usage",
    {
      title: "Splunk usage guidance",
      description: "Explain how to use and extend the Splunk MCP server.",
      argsSchema: { includeHealthSummary: z.boolean().optional() },
    },
    async ({ includeHealthSummary }) => {
      const health = includeHealthSummary ? `\n\nCurrent health:\n${JSON.stringify(getHealthStatus(config), null, 2)}` : "";
      return {
        messages: [
          {
            role: "user",
            content: { type: "text", text: `${SPLUNK_USAGE_PROMPT}${health}` },
          },
        ],
      };
    },
  );

  return server;
}

function wrapTool<TArgs extends Record<string, unknown>>(
  handler: (args: TArgs) => Promise<SplunkToolResult>,
): (args: TArgs) => Promise<SplunkToolResult> {
  return async (args: TArgs) => {
    try {
      return await handler(args);
    } catch (error) {
      return formatToolError(error);
    }
  };
}

function toToolResult(data: SplunkSearchResponse | SplunkEntitySummary[], kind: string): SplunkToolResult {
  return {
    content: [{ type: "text", text: JSON.stringify({ kind, data }, null, 2) }],
    structuredContent: { kind, data },
  };
}

export function formatToolError(error: unknown): SplunkToolResult {
  if (error instanceof SplunkApiError) {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({ error: error.message, status: error.status, details: error.details }, null, 2),
        },
      ],
      structuredContent: { error: error.message, status: error.status, details: error.details as unknown },
    };
  }

  const message = error instanceof Error ? error.message : String(error);
  return {
    content: [{ type: "text", text: JSON.stringify({ error: message }, null, 2) }],
    structuredContent: { error: message },
  };
}
