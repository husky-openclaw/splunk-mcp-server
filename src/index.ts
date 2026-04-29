#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { loadConfig } from "./config.js";
import { Logger } from "./logger.js";
import { createServer } from "./server.js";
import { SplunkClient } from "./splunk-client.js";

async function main(): Promise<void> {
  const config = loadConfig();
  const logger = new Logger(config.logLevel);
  const client = new SplunkClient(config);
  const server = createServer(config, client, logger);
  const transport = new StdioServerTransport();

  logger.info("Starting Splunk MCP server", {
    serverName: config.serverName,
    version: config.serverVersion,
    baseUrl: config.baseUrl,
    authMode: config.authMode,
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
