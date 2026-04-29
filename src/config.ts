import type { LogLevel, ServerConfig } from "./types.js";

const DEFAULT_LOG_LEVEL: LogLevel = "info";

function isLogLevel(value: string | undefined): value is LogLevel {
  return value === "debug" || value === "info" || value === "warn" || value === "error";
}

export function loadConfig(): ServerConfig {
  const logLevel = isLogLevel(process.env.LOG_LEVEL) ? process.env.LOG_LEVEL : DEFAULT_LOG_LEVEL;

  return {
    serverName: process.env.MCP_SERVER_NAME ?? "splunk-mcp-server",
    serverVersion: process.env.MCP_SERVER_VERSION ?? "0.1.0",
    logLevel,
    splunkBaseUrl: process.env.SPLUNK_BASE_URL,
  };
}
