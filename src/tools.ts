import { z } from "zod";
import { getHealthStatus } from "./health.js";
import type { Logger } from "./logger.js";
import type { ServerConfig } from "./types.js";

export const healthToolSchema = {
  verbose: z.boolean().optional().describe("Include the full health payload in the response."),
};

export function createHealthToolHandler(config: ServerConfig, logger: Logger) {
  return async ({ verbose }: { verbose?: boolean }) => {
    const health = getHealthStatus(config);
    logger.debug("Health tool invoked", { verbose: Boolean(verbose) });

    return {
      content: [
        {
          type: "text" as const,
          text: verbose
            ? JSON.stringify(health, null, 2)
            : `Splunk MCP server is healthy (version ${health.version}). Splunk configured: ${health.splunkConfigured ? "yes" : "no"}.`,
        },
      ],
    };
  };
}
