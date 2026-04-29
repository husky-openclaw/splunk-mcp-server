import { describe, expect, it } from 'vitest';

import authError from './fixtures/error-auth.json' with { type: 'json' };
import indexesFixture from './fixtures/indexes-success.json' with { type: 'json' };
import searchFixture from './fixtures/search-success.json' with { type: 'json' };
import { createMockFetch } from './helpers/mock-fetch.js';
import { SplunkClient } from '../src/splunk-client.js';

describe('SplunkClient', () => {
  it('posts searches to the Splunk export endpoint and returns normalized results', async () => {
    const { fetchImpl, calls } = createMockFetch([
      { ok: true, status: 200, body: searchFixture }
    ]);
    const client = new SplunkClient({
      baseUrl: 'https://splunk.example.com/',
      token: 'secret-token',
      fetchImpl
    });

    await expect(client.runSearch('search index=main error', { count: 2 })).resolves.toEqual({
      fields: ['host', 'source', 'status'],
      results: searchFixture.results
    });

    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe('https://splunk.example.com/services/search/jobs/export');
    expect(calls[0].options.method).toBe('POST');
    expect(calls[0].options.headers.Authorization).toBe('Bearer secret-token');
    expect(calls[0].options.body.toString()).toBe('search=search+index%3Dmain+error&count=2&output_mode=json');
  });

  it('maps index metadata into a compact shape', async () => {
    const { fetchImpl } = createMockFetch([
      { ok: true, status: 200, body: indexesFixture }
    ]);
    const client = new SplunkClient({
      baseUrl: 'https://splunk.example.com',
      token: 'secret-token',
      fetchImpl
    });

    await expect(client.listIndexes({ count: 2 })).resolves.toEqual([
      { name: 'main', totalEventCount: 420, maxTotalDataSizeMB: 512000 },
      { name: 'security', totalEventCount: 12, maxTotalDataSizeMB: 20480 }
    ]);
  });

  it('surfaces Splunk API errors with code, status, and payload', async () => {
    const { fetchImpl } = createMockFetch([
      { ok: false, status: 401, body: authError }
    ]);
    const client = new SplunkClient({
      baseUrl: 'https://splunk.example.com',
      token: 'bad-token',
      fetchImpl
    });

    await expect(client.runSearch('search index=_internal')).rejects.toMatchObject({
      message: 'Unauthorized',
      code: 'search_failed',
      status: 401,
      payload: authError
    });
  });
});
