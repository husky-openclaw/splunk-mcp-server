# Development guide

This guide explains how to work on the Splunk MCP server as the runtime implementation lands.

## Local prerequisites

- Node.js 20+
- npm
- access to a Splunk environment for integration testing
- a scoped Splunk service token, or a test username/password

## Recommended setup

```bash
npm install
cp .env.example .env.local
```

Populate `.env.local` with real values, then run:

```bash
npm run dev
```

## Suggested implementation boundaries

Keep the codebase split into a few simple layers:

1. **config layer**
   - Reads environment variables
   - Validates required settings
   - Resolves auth mode, namespace defaults, timeout, and TLS settings

2. **Splunk client layer**
   - Owns HTTP requests to Splunk
   - Centralizes auth headers and request options
   - Converts raw failures into actionable application errors

3. **MCP server layer**
   - Registers tools/resources/prompts
   - Validates input schemas
   - Maps Splunk client results into MCP-friendly output

This separation makes it easier to test and extend the project without turning handlers into one large integration blob.

## Adding a new MCP tool

When you add a tool, use this checklist:

### 1. Define the contract first

Write down:

- tool name
- purpose
- required inputs
- optional inputs
- output shape
- error behavior

### 2. Keep request code reusable

If two tools both need access to Splunk search or metadata endpoints, share the lower-level request code instead of duplicating REST logic in handlers.

### 3. Normalize outputs

MCP consumers usually benefit from:

- explicit field names
- small, stable payloads
- summary text plus structured data when useful
- pagination or row limits for large result sets

### 4. Add tests at the right layer

Prefer a mix of:

- unit tests for config parsing and validation
- unit tests for output shaping
- integration-style tests for Splunk request mapping, ideally with mocked HTTP responses

## Configuration expectations

The project standardizes on these environment variables:

- `SPLUNK_URL`
- `SPLUNK_AUTH_MODE`
- `SPLUNK_TOKEN` or `SPLUNK_USERNAME` / `SPLUNK_PASSWORD`
- `SPLUNK_APP`
- `SPLUNK_OWNER`
- `SPLUNK_TIMEOUT_MS`
- `SPLUNK_VERIFY_TLS`
- `SPLUNK_CA_CERT_PATH`

Avoid scattering `process.env` access through the codebase. Read and validate env values once, then pass typed config objects around.

## Error-handling guidance

Prefer errors that tell developers what to fix quickly. Good errors usually include:

- which config value is missing or invalid
- whether the failure happened before or after contacting Splunk
- whether the issue is auth, TLS, timeout, namespace, or request-shape related

Avoid dumping raw secrets, full auth headers, or other sensitive material into logs.

## Testing guidance

As test coverage grows, aim to cover:

- missing required env vars
- invalid auth mode combinations
- TLS option handling
- namespace default behavior
- successful result normalization
- common Splunk API failure translation

## Documentation expectations

Any change that affects setup, configuration, behavior, or outputs should update:

- `README.md` for user/developer onboarding
- this guide if the architecture or workflow changes
- `docs/troubleshooting.md` if the change adds a new operational failure mode
