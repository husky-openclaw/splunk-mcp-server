import { SplunkConfig } from './types.js';

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function loadConfig(): SplunkConfig {
  const baseUrl = required('SPLUNK_BASE_URL').replace(/\/$/, '');
  const username = required('SPLUNK_USERNAME');
  const password = required('SPLUNK_PASSWORD');

  return {
    baseUrl,
    username,
    password,
    owner: process.env.SPLUNK_OWNER ?? 'nobody',
    app: process.env.SPLUNK_APP ?? 'search',
    defaultSearchPreview: (process.env.SPLUNK_SEARCH_PREVIEW ?? 'false').toLowerCase() === 'true',
  };
}
