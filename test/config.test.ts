import { describe, expect, it } from 'vitest';
import { ConfigError, getConfigSchema, loadConfig } from '../src/config.js';

describe('loadConfig', () => {
  it('loads token-based configuration with safe defaults', () => {
    const config = loadConfig({
      SPLUNK_URL: 'https://splunk.example.com:8089',
      SPLUNK_AUTH_MODE: 'token',
      SPLUNK_TOKEN: 'secret-token',
    });

    expect(config.authMode).toBe('token');
    expect(config.credentials).toEqual({ type: 'token', token: 'secret-token' });
    expect(config.app).toBe('search');
    expect(config.owner).toBe('nobody');
    expect(config.timeoutMs).toBe(30000);
    expect(config.tls.verify).toBe(true);
  });

  it('loads basic auth configuration', () => {
    const config = loadConfig({
      SPLUNK_URL: 'https://splunk.example.com:8089',
      SPLUNK_AUTH_MODE: 'basic',
      SPLUNK_USERNAME: 'svc-mcp',
      SPLUNK_PASSWORD: 'super-secret',
      SPLUNK_VERIFY_TLS: 'true',
      SPLUNK_TIMEOUT_MS: '1000',
      NODE_ENV: 'test',
    });

    expect(config.authMode).toBe('basic');
    expect(config.credentials).toEqual({ type: 'basic', username: 'svc-mcp', password: 'super-secret' });
    expect(config.timeoutMs).toBe(1000);
    expect(config.nodeEnv).toBe('test');
  });

  it('rejects conflicting auth sources', () => {
    expect(() =>
      loadConfig({
        SPLUNK_URL: 'https://splunk.example.com:8089',
        SPLUNK_AUTH_MODE: 'token',
        SPLUNK_TOKEN: 'secret-token',
        SPLUNK_USERNAME: 'svc-mcp',
      }),
    ).toThrow(ConfigError);
  });

  it('rejects insecure production tls settings', () => {
    expect(() =>
      loadConfig({
        SPLUNK_URL: 'https://splunk.example.com:8089',
        SPLUNK_AUTH_MODE: 'token',
        SPLUNK_TOKEN: 'secret-token',
        SPLUNK_VERIFY_TLS: 'false',
        NODE_ENV: 'production',
      }),
    ).toThrow(/SPLUNK_VERIFY_TLS=false is not allowed when NODE_ENV=production/);
  });

  it('exports a schema with required top-level settings', () => {
    const schema = getConfigSchema();
    expect(schema.type).toBe('object');
    expect(schema.required).toEqual(['SPLUNK_URL', 'SPLUNK_AUTH_MODE']);
  });
});
