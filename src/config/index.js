import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const DEFAULTS = {
  app: 'search',
  owner: 'nobody',
  timeoutMs: 30_000,
  verifyTls: true,
  nodeEnv: 'development',
};

const schemaPath = fileURLToPath(new URL('./schema.json', import.meta.url));

export function getConfigSchema() {
  return JSON.parse(readFileSync(schemaPath, 'utf8'));
}

export function loadConfig(env = process.env) {
  const issues = [];
  const url = required(env.SPLUNK_URL, 'SPLUNK_URL', issues);
  const authMode = required(env.SPLUNK_AUTH_MODE, 'SPLUNK_AUTH_MODE', issues);

  if (url) {
    validateHttpsUrl(url, issues, 'SPLUNK_URL');
  }

  if (authMode && !['token', 'basic'].includes(authMode)) {
    issues.push('SPLUNK_AUTH_MODE must be either "token" or "basic".');
  }

  const verifyTls = parseBoolean(env.SPLUNK_VERIFY_TLS ?? 'true', 'SPLUNK_VERIFY_TLS', issues);
  const timeoutMs = parseInteger(env.SPLUNK_TIMEOUT_MS ?? String(DEFAULTS.timeoutMs), 'SPLUNK_TIMEOUT_MS', issues, 1);
  const nodeEnv = env.NODE_ENV ?? DEFAULTS.nodeEnv;

  if (!['development', 'test', 'production'].includes(nodeEnv)) {
    issues.push('NODE_ENV must be one of development, test, or production.');
  }

  if (env.SPLUNK_CA_CERT_PATH && verifyTls === false) {
    issues.push('SPLUNK_CA_CERT_PATH cannot be combined with SPLUNK_VERIFY_TLS=false.');
  }

  let credentials;

  if (authMode === 'token') {
    const token = required(env.SPLUNK_TOKEN, 'SPLUNK_TOKEN', issues);
    if (env.SPLUNK_USERNAME || env.SPLUNK_PASSWORD) {
      issues.push('Do not set SPLUNK_USERNAME or SPLUNK_PASSWORD when SPLUNK_AUTH_MODE=token.');
    }
    credentials = token ? { type: 'token', token } : undefined;
  }

  if (authMode === 'basic') {
    const username = required(env.SPLUNK_USERNAME, 'SPLUNK_USERNAME', issues);
    const password = required(env.SPLUNK_PASSWORD, 'SPLUNK_PASSWORD', issues);
    if (env.SPLUNK_TOKEN) {
      issues.push('Do not set SPLUNK_TOKEN when SPLUNK_AUTH_MODE=basic.');
    }
    credentials = username && password ? { type: 'basic', username, password } : undefined;
  }

  if (nodeEnv === 'production' && verifyTls === false) {
    issues.push('SPLUNK_VERIFY_TLS=false is not allowed when NODE_ENV=production.');
  }

  if (issues.length > 0) {
    throw new ConfigError(issues);
  }

  return {
    url,
    authMode,
    credentials,
    app: env.SPLUNK_APP || DEFAULTS.app,
    owner: env.SPLUNK_OWNER || DEFAULTS.owner,
    timeoutMs,
    tls: {
      verify: verifyTls,
      caCertPath: env.SPLUNK_CA_CERT_PATH || undefined,
    },
    nodeEnv,
  };
}

export class ConfigError extends Error {
  constructor(issues) {
    super(`Invalid Splunk MCP configuration:\n- ${issues.join('\n- ')}`);
    this.name = 'ConfigError';
    this.issues = issues;
  }
}

function required(value, name, issues) {
  if (!value) {
    issues.push(`${name} is required.`);
    return undefined;
  }
  return value;
}

function parseBoolean(value, name, issues) {
  if (value === 'true') return true;
  if (value === 'false') return false;
  issues.push(`${name} must be "true" or "false".`);
  return undefined;
}

function parseInteger(value, name, issues, min) {
  if (!/^[0-9]+$/.test(value)) {
    issues.push(`${name} must be a positive integer.`);
    return undefined;
  }
  const parsed = Number.parseInt(value, 10);
  if (parsed < min) {
    issues.push(`${name} must be greater than or equal to ${min}.`);
    return undefined;
  }
  return parsed;
}

function validateHttpsUrl(value, issues, name) {
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:') {
      issues.push(`${name} must use https.`);
    }
  } catch {
    issues.push(`${name} must be a valid URL.`);
  }
}
