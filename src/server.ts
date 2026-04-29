import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { SplunkClient, SplunkApiError } from './splunk-client.js';
import { SplunkEntitySummary, SplunkSearchResponse, SplunkToolResult } from './types.js';

const positiveInt = z.number().int().min(0).max(1000);

export function createServer(client: SplunkClient): McpServer {
  const server = new McpServer({
    name: 'splunk-mcp-server',
    version: '0.1.0',
  });

  server.tool(
    'splunk_search',
    'Execute a Splunk search query and return result rows.',
    {
      query: z.string().min(1),
      earliestTime: z.string().optional(),
      latestTime: z.string().optional(),
      execMode: z.enum(['blocking', 'oneshot', 'normal']).optional(),
      timeoutSeconds: z.number().int().min(1).max(600).optional(),
      preview: z.boolean().optional(),
      count: positiveInt.optional(),
      offset: positiveInt.optional(),
    },
    wrapTool(async (args) => toTextResult(await client.runSearch(args), 'search')),
  );

  server.tool(
    'splunk_list_indexes',
    'List Splunk indexes with pagination.',
    {
      count: positiveInt.optional(),
      offset: positiveInt.optional(),
    },
    wrapTool(async (args) => toTextResult(await client.listIndexes(args), 'indexes')),
  );

  server.tool(
    'splunk_list_saved_searches',
    'List saved searches from the configured Splunk namespace.',
    {
      count: positiveInt.optional(),
      offset: positiveInt.optional(),
    },
    wrapTool(async (args) => toTextResult(await client.listSavedSearches(args), 'saved_searches')),
  );

  server.tool(
    'splunk_list_apps',
    'List locally installed Splunk apps.',
    {
      count: positiveInt.optional(),
      offset: positiveInt.optional(),
    },
    wrapTool(async (args) => toTextResult(await client.listApps(args), 'apps')),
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

function toTextResult(data: SplunkSearchResponse | SplunkEntitySummary[], kind: string): SplunkToolResult {
  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify({ kind, data }, null, 2),
      },
    ],
  };
}

export function formatToolError(error: unknown): SplunkToolResult {
  if (error instanceof SplunkApiError) {
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              error: error.message,
              status: error.status,
              details: error.details,
            },
            null,
            2,
          ),
        },
      ],
    };
  }

  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify({ error: error instanceof Error ? error.message : String(error) }, null, 2),
      },
    ],
  };
}
