import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { LogLevel, ServerConfig, SplunkCredentials } from "./types.js";

const DEFAULTS = {
  app: "search",
  owner: "nobody",
  timeoutMs: 30_000,
  nodeEnv: "development",
  logLevel: "info" satisfies LogLevel,
  serverName: "splunk-mcp-server",
  serverVersion: "0.1.0",
  defaultSearchPreview: false,
};

const schemaPath = fileURLToPath(new URL("./config/schema.json", import.meta.url));

export class ConfigError extends Error {
  constructor(readonly issues: string[]) {
    super(`Invalid Splunk MCP configuration:\n- ${issues.join("\n- ")}`);
    this.name = "ConfigError";
  }
}

export function getConfigSchema(): Record<string, unknown> {
  return JSON.parse(readFileSync(schemaPath, "utf8")) as Record<string, unknown>;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  const issues: string[] = [];
  const baseUrl = required(env.SPLUNK_URL ?? env.SPLUNK_BASE_URL, "SPLUNK_URL", issues)?.replace(/\/$/, "");
  const authMode = required(env.SPLUNK_AUTH_MODE, "SPLUNK_AUTH_MODE", issues) as "token" | "basic" | undefined;

  if (baseUrl) validateHttpsUrl(baseUrl, issues, "SPLUNK_URL");
  if (authMode && authMode !== "token" && authMode !== "basic") {
    issues.push('SPLUNK_AUTH_MODE must be either "token" or "basic".');
  }

  const verifyTls = parseBoolean(env.SPLUNK_VERIFY_TLS ?? "true", "SPLUNK_VERIFY_TLS", issues);
  const timeoutMs = parseInteger(env.SPLUNK_TIMEOUT_MS ?? String(DEFAULTS.timeoutMs), "SPLUNK_TIMEOUT_MS", issues, 1);
  const logLevel = parseLogLevel(env.LOG_LEVEL ?? DEFAULTS.logLevel, issues);
  const nodeEnv = parseNodeEnv(env.NODE_ENV ?? DEFAULTS.nodeEnv, issues);
  const defaultSearchPreview = parseBoolean(
    env.SPLUNK_SEARCH_PREVIEW ?? String(DEFAULTS.defaultSearchPreview),
    "SPLUNK_SEARCH_PREVIEW",
    issues,
  );

  if (env.SPLUNK_CA_CERT_PATH && verifyTls === false) {
    issues.push("SPLUNK_CA_CERT_PATH cannot be combined with SPLUNK_VERIFY_TLS=false.");
  }

  let credentials: SplunkCredentials | undefined;
  if (authMode === "token") {
    const token = required(env.SPLUNK_TOKEN, "SPLUNK_TOKEN", issues);
    if (env.SPLUNK_USERNAME || env.SPLUNK_PASSWORD) {
      issues.push("Do not set SPLUNK_USERNAME or SPLUNK_PASSWORD when SPLUNK_AUTH_MODE=token.");
    }
    if (token) credentials = { type: "token", token };
  }

  if (authMode === "basic") {
    const username = required(env.SPLUNK_USERNAME, "SPLUNK_USERNAME", issues);
    const password = required(env.SPLUNK_PASSWORD, "SPLUNK_PASSWORD", issues);
    if (env.SPLUNK_TOKEN) {
      issues.push("Do not set SPLUNK_TOKEN when SPLUNK_AUTH_MODE=basic.");
    }
    if (username && password) credentials = { type: "basic", username, password };
  }

  if (nodeEnv === "production" && verifyTls === false) {
    issues.push("SPLUNK_VERIFY_TLS=false is not allowed when NODE_ENV=production.");
  }

  if (issues.length > 0 || !baseUrl || !authMode || !credentials || verifyTls === undefined || timeoutMs === undefined || !logLevel || !nodeEnv || defaultSearchPreview === undefined) {
    throw new ConfigError(issues);
  }

  return {
    serverName: env.MCP_SERVER_NAME ?? DEFAULTS.serverName,
    serverVersion: env.MCP_SERVER_VERSION ?? DEFAULTS.serverVersion,
    logLevel,
    nodeEnv,
    baseUrl,
    authMode,
    credentials,
    app: env.SPLUNK_APP || DEFAULTS.app,
    owner: env.SPLUNK_OWNER || DEFAULTS.owner,
    timeoutMs,
    defaultSearchPreview,
    tls: {
      verify: verifyTls,
      caCertPath: env.SPLUNK_CA_CERT_PATH || undefined,
    },
  };
}

function required(value: string | undefined, name: string, issues: string[]): string | undefined {
  if (!value) {
    issues.push(`${name} is required.`);
    return undefined;
  }
  return value;
}

function parseBoolean(value: string, name: string, issues: string[]): boolean | undefined {
  if (value === "true") return true;
  if (value === "false") return false;
  issues.push(`${name} must be "true" or "false".`);
  return undefined;
}

function parseInteger(value: string, name: string, issues: string[], min: number): number | undefined {
  if (!/^[0-9]+$/.test(value)) {
    issues.push(`${name} must be a positive integer.`);
    return undefined;
  }
  const parsed = Number.parseInt(value, 10);
  if (parsed < min) {
    issues.push(`${name} must be greater than or equal to ${min}.`);
    return undefined;
  }
  return parsed;
}

function parseLogLevel(value: string, issues: string[]): LogLevel | undefined {
  if (value === "debug" || value === "info" || value === "warn" || value === "error") return value;
  issues.push("LOG_LEVEL must be one of debug, info, warn, or error.");
  return undefined;
}

function parseNodeEnv(value: string, issues: string[]): ServerConfig["nodeEnv"] | undefined {
  if (value === "development" || value === "test" || value === "production") return value;
  issues.push("NODE_ENV must be one of development, test, or production.");
  return undefined;
}

function validateHttpsUrl(value: string, issues: string[], name: string): void {
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:") {
      issues.push(`${name} must use https.`);
    }
  } catch {
    issues.push(`${name} must be a valid URL.`);
  }
}
