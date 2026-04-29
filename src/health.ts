import type { ServerConfig } from "./types.js";

export interface HealthStatus {
  ok: boolean;
  timestamp: string;
  version: string;
  splunkConfigured: boolean;
  authMode: ServerConfig["authMode"];
  namespace: {
    app: string;
    owner: string;
  };
}

export function getHealthStatus(config: ServerConfig): HealthStatus {
  return {
    ok: true,
    timestamp: new Date().toISOString(),
    version: config.serverVersion,
    splunkConfigured: Boolean(config.baseUrl),
    authMode: config.authMode,
    namespace: {
      app: config.app,
      owner: config.owner,
    },
  };
}
