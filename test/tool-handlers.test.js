import { describe, expect, it, vi } from 'vitest';

import { createToolHandlers } from '../src/tool-handlers.js';

describe('createToolHandlers', () => {
  it('formats search results for MCP tool responses', async () => {
    const client = {
      runSearch: vi.fn().mockResolvedValue({
        fields: ['host'],
        results: [{ host: 'idx-01' }]
      })
    };

    const handlers = createToolHandlers(client);
    const response = await handlers.search({ query: 'search index=main', count: 1 });

    expect(client.runSearch).toHaveBeenCalledWith('search index=main', { count: 1 });
    expect(response.structuredContent).toEqual({
      fields: ['host'],
      results: [{ host: 'idx-01' }]
    });
    expect(response.content[0]).toEqual({
      type: 'text',
      text: JSON.stringify(response.structuredContent, null, 2)
    });
  });

  it('requires a query for search requests', async () => {
    const handlers = createToolHandlers({
      runSearch: vi.fn(),
      listIndexes: vi.fn()
    });

    await expect(handlers.search({})).rejects.toThrow('query is required');
  });

  it('wraps index listings in structured content', async () => {
    const client = {
      listIndexes: vi.fn().mockResolvedValue([{ name: 'main', totalEventCount: 10, maxTotalDataSizeMB: 100 }])
    };

    const handlers = createToolHandlers(client);
    const response = await handlers.listIndexes({ count: 10 });

    expect(client.listIndexes).toHaveBeenCalledWith({ count: 10 });
    expect(response.structuredContent).toEqual({
      indexes: [{ name: 'main', totalEventCount: 10, maxTotalDataSizeMB: 100 }]
    });
  });
});
