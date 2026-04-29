# Configuration and authentication design

This project uses an environment-driven configuration model so the MCP server can run safely in local development, CI, and production without hard-coding Splunk connection details.

## Supported connection targets

- **Splunk Enterprise**: point `SPLUNK_URL` at the management endpoint, typically `https://<host>:8089`.
- **Splunk Cloud**: point `SPLUNK_URL` at the stack URL provided for your deployment. Keep TLS verification enabled.

## Authentication modes

### 1. Token authentication (recommended)

Use `SPLUNK_AUTH_MODE=token` together with `SPLUNK_TOKEN`.

Why this is the default recommendation:
- avoids storing long-lived user passwords in app config
- works well with scoped service credentials
- is easier to rotate in secret managers

### 2. Basic authentication

Use `SPLUNK_AUTH_MODE=basic` together with `SPLUNK_USERNAME` and `SPLUNK_PASSWORD` only when token-based access is unavailable.

## Environment contract

Required variables:
- `SPLUNK_URL`
- `SPLUNK_AUTH_MODE`
- `SPLUNK_TOKEN` when `SPLUNK_AUTH_MODE=token`
- `SPLUNK_USERNAME` and `SPLUNK_PASSWORD` when `SPLUNK_AUTH_MODE=basic`

Optional variables:
- `SPLUNK_APP` default: `search`
- `SPLUNK_OWNER` default: `nobody`
- `SPLUNK_TIMEOUT_MS` default: `30000`
- `SPLUNK_VERIFY_TLS` default: `true`
- `SPLUNK_CA_CERT_PATH` for internal/private CA chains

The repository includes:
- `.env.example` for local setup shape
- `src/config/schema.json` for machine-readable validation rules
- `src/config/index.js` and `index.d.ts` for runtime loading and typing

## Local development vs production

### Local development

Recommended pattern:
1. copy `.env.example` to `.env.local`
2. fill in development-only credentials
3. keep `.env.local` out of version control
4. prefer a non-production Splunk instance and scoped token

`SPLUNK_VERIFY_TLS=false` is allowed only outside production, and should be reserved for trusted local setups such as self-signed test labs.

### Production

Recommended pattern:
- inject secrets from a real secret manager or platform secret store
- keep `SPLUNK_VERIFY_TLS=true`
- prefer token auth with least-privilege service credentials
- rotate tokens regularly
- if your deployment uses private PKI, provide `SPLUNK_CA_CERT_PATH` instead of disabling verification

The runtime validator blocks `SPLUNK_VERIFY_TLS=false` when `NODE_ENV=production`.

## Secrets handling guidance

- Never commit real tokens, usernames, passwords, or CA bundles.
- Do not mix auth methods in the same environment.
- Scope Splunk credentials to only the indexes, apps, and metadata operations required by the MCP server.
- Use separate credentials for local, CI, staging, and production environments.
- Prefer secret delivery through environment injection rather than checked-in config files.

## Validation behavior

`loadConfig()` fails fast on:
- missing required settings
- unsupported auth mode values
- non-HTTPS URLs
- conflicting token/basic credentials
- invalid timeout or TLS flags
- insecure production TLS settings
