import { describe, expect, it } from 'vitest';
import authError from './fixtures/error-auth.json';
import indexesFixture from './fixtures/indexes-success.json';
import searchFixture from './fixtures/search-success.json';
import { createMockFetch } from './helpers/mock-fetch.js';
import { SplunkClient } from '../src/splunk-client.js';
import type { ServerConfig } from '../src/types.js';

const tokenConfig: ServerConfig = {
  serverName: 'splunk-mcp-server',
  serverVersion: '0.1.0',
  logLevel: 'info',
  nodeEnv: 'test',
  baseUrl: 'https://splunk.example.com',
  authMode: 'token',
  credentials: { type: 'token', token: 'secret-token' },
  owner: 'nobody',
  app: 'search',
  timeoutMs: 30000,
  defaultSearchPreview: false,
  tls: { verify: true },
};

describe('SplunkClient', () => {
  it('posts searches to the Splunk export endpoint and returns normalized results', async () => {
    const { fetchImpl, calls } = createMockFetch([{ ok: true, status: 200, body: searchFixture }]);
    const client = new SplunkClient(tokenConfig, fetchImpl);

    await expect(client.runSearch({ query: 'search index=main error', count: 2 })).resolves.toMatchObject({
      fields: ['host', 'source', 'status'],
      rows: searchFixture.results,
    });

    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe('https://splunk.example.com/services/search/jobs/export?output_mode=json');
    expect(calls[0].options.method).toBe('POST');
    expect((calls[0].options.headers as Record<string, string>).Authorization).toBe('Bearer secret-token');
    expect(String(calls[0].options.body)).toContain('search=search+index%3Dmain+error');
  });

  it('maps index metadata into a compact shape', async () => {
    const { fetchImpl } = createMockFetch([{ ok: true, status: 200, body: indexesFixture }]);
    const client = new SplunkClient(tokenConfig, fetchImpl);

    await expect(client.listIndexes({ count: 2 })).resolves.toMatchObject([
      { name: 'main' },
      { name: 'security' },
    ]);
  });

  it('surfaces Splunk API errors with status and payload', async () => {
    const { fetchImpl } = createMockFetch([{ ok: false, status: 401, body: authError }]);
    const client = new SplunkClient(tokenConfig, fetchImpl);

    await expect(client.runSearch({ query: 'search index=_internal' })).rejects.toMatchObject({
      status: 401,
      details: authError,
    });
  });
});
