export interface ServerConfig {
  serverName: string;
  serverVersion: string;
  logLevel: LogLevel;
  splunkBaseUrl?: string;
}

export type LogLevel = "debug" | "info" | "warn" | "error";
