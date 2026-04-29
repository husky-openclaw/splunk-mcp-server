import test from 'node:test';
import assert from 'node:assert/strict';

import { ConfigError, getConfigSchema, loadConfig } from '../src/config/index.js';

test('loads token-based configuration with safe defaults', () => {
  const config = loadConfig({
    SPLUNK_URL: 'https://splunk.example.com:8089',
    SPLUNK_AUTH_MODE: 'token',
    SPLUNK_TOKEN: 'secret-token',
  });

  assert.equal(config.authMode, 'token');
  assert.deepEqual(config.credentials, { type: 'token', token: 'secret-token' });
  assert.equal(config.app, 'search');
  assert.equal(config.owner, 'nobody');
  assert.equal(config.timeoutMs, 30000);
  assert.equal(config.tls.verify, true);
});

test('loads basic auth configuration', () => {
  const config = loadConfig({
    SPLUNK_URL: 'https://splunk.example.com:8089',
    SPLUNK_AUTH_MODE: 'basic',
    SPLUNK_USERNAME: 'svc-mcp',
    SPLUNK_PASSWORD: 'super-secret',
    SPLUNK_VERIFY_TLS: 'true',
    SPLUNK_TIMEOUT_MS: '1000',
    NODE_ENV: 'test',
  });

  assert.equal(config.authMode, 'basic');
  assert.deepEqual(config.credentials, {
    type: 'basic',
    username: 'svc-mcp',
    password: 'super-secret',
  });
  assert.equal(config.timeoutMs, 1000);
  assert.equal(config.nodeEnv, 'test');
});

test('rejects conflicting auth sources', () => {
  assert.throws(
    () => loadConfig({
      SPLUNK_URL: 'https://splunk.example.com:8089',
      SPLUNK_AUTH_MODE: 'token',
      SPLUNK_TOKEN: 'secret-token',
      SPLUNK_USERNAME: 'svc-mcp',
    }),
    (error) => {
      assert.equal(error instanceof ConfigError, true);
      assert.match(error.message, /Do not set SPLUNK_USERNAME or SPLUNK_PASSWORD/);
      return true;
    },
  );
});

test('rejects insecure production tls settings', () => {
  assert.throws(
    () => loadConfig({
      SPLUNK_URL: 'https://splunk.example.com:8089',
      SPLUNK_AUTH_MODE: 'token',
      SPLUNK_TOKEN: 'secret-token',
      SPLUNK_VERIFY_TLS: 'false',
      NODE_ENV: 'production',
    }),
    /SPLUNK_VERIFY_TLS=false is not allowed when NODE_ENV=production/,
  );
});

test('exports a schema with required top-level settings', () => {
  const schema = getConfigSchema();

  assert.equal(schema.type, 'object');
  assert.deepEqual(schema.required, ['SPLUNK_URL', 'SPLUNK_AUTH_MODE']);
});
