#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { loadConfig } from "./config.js";
import { getHealthStatus } from "./health.js";
import { Logger } from "./logger.js";
import { SPLUNK_USAGE_PROMPT } from "./prompts.js";
import { createHealthToolHandler, healthToolSchema } from "./tools.js";

async function main(): Promise<void> {
  const config = loadConfig();
  const logger = new Logger(config.logLevel);

  const server = new McpServer({
    name: config.serverName,
    version: config.serverVersion,
  });

  server.registerTool(
    "health_check",
    {
      title: "Health check",
      description: "Report server health and whether Splunk connection settings are present.",
      inputSchema: healthToolSchema,
    },
    createHealthToolHandler(config, logger),
  );

  server.registerPrompt(
    "splunk_usage",
    {
      title: "Splunk usage guidance",
      description: "Explain how to use and extend the Splunk MCP server.",
      argsSchema: {
        includeHealthSummary: z.boolean().optional(),
      },
    },
    async ({ includeHealthSummary }) => {
      const health = includeHealthSummary ? `\n\nCurrent health:\n${JSON.stringify(getHealthStatus(config), null, 2)}` : "";

      return {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: `${SPLUNK_USAGE_PROMPT}${health}`,
            },
          },
        ],
      };
    },
  );

  const transport = new StdioServerTransport();

  logger.info("Starting Splunk MCP server", {
    serverName: config.serverName,
    version: config.serverVersion,
    splunkConfigured: Boolean(config.splunkBaseUrl),
  });

  await server.connect(transport);
  logger.info("Splunk MCP server connected to stdio transport");
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(
    `${JSON.stringify({ timestamp: new Date().toISOString(), level: "error", message: "Fatal startup error", meta: { error: message } })}\n`,
  );
  process.exit(1);
});
