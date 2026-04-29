export type LogLevel = "debug" | "info" | "warn" | "error";

export type SplunkCredentials =
  | { type: "token"; token: string }
  | { type: "basic"; username: string; password: string };

export interface SplunkTlsConfig {
  verify: boolean;
  caCertPath?: string;
}

export interface SplunkConfig {
  baseUrl: string;
  authMode: "token" | "basic";
  credentials: SplunkCredentials;
  owner: string;
  app: string;
  defaultSearchPreview: boolean;
  timeoutMs: number;
  tls: SplunkTlsConfig;
}

export interface ServerConfig extends SplunkConfig {
  serverName: string;
  serverVersion: string;
  logLevel: LogLevel;
  nodeEnv: "development" | "test" | "production";
}

export interface SplunkPagination {
  count?: number;
  offset?: number;
}

export interface SplunkSearchParams extends SplunkPagination {
  query: string;
  earliestTime?: string;
  latestTime?: string;
  execMode?: "normal" | "blocking" | "oneshot";
  timeoutSeconds?: number;
  preview?: boolean;
}

export interface SplunkEntitySummary {
  name: string;
  title?: string;
  description?: string;
  disabled?: boolean;
  updated?: string;
  links?: Record<string, string>;
  acl?: Record<string, unknown>;
  raw?: Record<string, unknown>;
}

export interface SplunkSearchResponse {
  sid?: string;
  fields?: string[];
  rows: Array<Record<string, unknown>>;
  messages?: Array<Record<string, unknown>>;
  resultCount?: number;
  preview?: boolean;
  raw?: unknown;
}

export type SplunkToolResult = {
  content: Array<{ type: "text"; text: string }>;
  structuredContent?: Record<string, unknown>;
};
