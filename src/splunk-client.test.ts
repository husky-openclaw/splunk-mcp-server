import test from 'node:test';
import assert from 'node:assert/strict';
import { SplunkClient } from './splunk-client.js';
import { SplunkConfig } from './types.js';

const config: SplunkConfig = {
  baseUrl: 'https://splunk.example.com',
  username: 'user',
  password: 'pass',
  owner: 'nobody',
  app: 'search',
  defaultSearchPreview: false,
};

test('runSearch maps field/row payloads into objects', async () => {
  const originalFetch = global.fetch;
  global.fetch = async () =>
    new Response(
      JSON.stringify({
        fields: ['host', 'count'],
        rows: [['web-1', 4]],
      }),
      { status: 200, headers: { 'content-type': 'application/json' } },
    );

  const client = new SplunkClient(config);
  const result = await client.runSearch({ query: 'search index=_internal', execMode: 'oneshot' });

  assert.deepEqual(result.fields, ['host', 'count']);
  assert.deepEqual(result.rows, [{ host: 'web-1', count: 4 }]);

  global.fetch = originalFetch;
});

test('listSavedSearches applies namespace path', async () => {
  const originalFetch = global.fetch;
  let requestedUrl = '';
  global.fetch = async (input) => {
    requestedUrl = String(input);
    return new Response(JSON.stringify({ entry: [] }), { status: 200, headers: { 'content-type': 'application/json' } });
  };

  const client = new SplunkClient(config);
  await client.listSavedSearches({ count: 5, offset: 10 });

  assert.match(requestedUrl, /\/servicesNS\/nobody\/search\/saved\/searches/);
  assert.match(requestedUrl, /count=5/);
  assert.match(requestedUrl, /offset=10/);

  global.fetch = originalFetch;
});
