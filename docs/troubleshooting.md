# Troubleshooting

This page collects the most common developer and operator issues for the Splunk MCP server.

## Startup failures

### Missing environment variables

Symptoms:

- the server exits immediately
- config validation fails during startup

What to check:

- `SPLUNK_URL` is set
- `SPLUNK_AUTH_MODE` is set to `token` or `basic`
- the matching auth variables are present for the selected mode

## Authentication issues

### Token auth does not work

Check:

- the token is current and not revoked
- the token has enough permissions for the requested Splunk endpoints
- your Splunk deployment expects bearer-token style auth for the endpoint you are using

### Basic auth does not work

Check:

- username and password are correct
- the service account is allowed to sign in through the relevant API surface
- there are no MFA or SSO constraints blocking password-based API access

## TLS and certificate errors

Symptoms can include certificate verification failures, self-signed certificate errors, or handshake problems.

Recommended order of operations:

1. confirm `SPLUNK_URL` is correct
2. keep `SPLUNK_VERIFY_TLS=true`
3. provide `SPLUNK_CA_CERT_PATH` when using a private CA
4. only disable verification temporarily in controlled local debugging

## Timeout and connectivity problems

Check:

- DNS resolution for the Splunk host
- firewall or VPN access from the machine running the MCP server
- whether the management/API port is reachable
- whether `SPLUNK_TIMEOUT_MS` is too low for your environment

## Namespace confusion

If searches or object lookups return unexpected results, verify:

- `SPLUNK_APP`
- `SPLUNK_OWNER`
- whether the target object is private, shared, or app-scoped

## Local development problems

### `npm install` fails

- confirm you are on Node.js 20+
- remove `node_modules` and reinstall if needed
- verify the branch you are on includes `package.json`

### `npm run dev` fails

- make sure the branch includes the runtime scaffold
- confirm `.env.local` has valid values
- re-run after `npm install`

### `npm run build` fails

- check for TypeScript compile errors
- confirm source files are present on the branch you are validating
- align imports, output paths, and `package.json` script names

## Debugging tips

- start with config validation before testing Splunk requests
- test against the simplest possible Splunk endpoint first
- log high-level request context, but never secrets
- prefer small, typed helper functions over large inline handlers
