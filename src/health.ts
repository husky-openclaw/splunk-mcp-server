import type { ServerConfig } from "./types.js";

export interface HealthStatus {
  ok: boolean;
  timestamp: string;
  version: string;
  splunkConfigured: boolean;
}

export function getHealthStatus(config: ServerConfig): HealthStatus {
  return {
    ok: true,
    timestamp: new Date().toISOString(),
    version: config.serverVersion,
    splunkConfigured: Boolean(config.splunkBaseUrl),
  };
}
