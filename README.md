# Splunk MCP Server

Model Context Protocol (MCP) server for Splunk search and metadata operations.

This project exposes a safe, developer-friendly MCP surface for querying Splunk, inspecting metadata, and wiring Splunk into MCP-compatible clients.

## What it does today

The current server includes:

- `health_check` for local server readiness and config visibility
- `splunk_search` for bounded SPL execution
- `splunk_list_indexes` for index discovery
- `splunk_list_saved_searches` for namespace-scoped saved search discovery
- `splunk_list_apps` for app metadata discovery
- environment-driven configuration with validation for **token** and **basic** auth
- TypeScript build/runtime setup and mocked tests

## Project docs

- [Scope and use cases](docs/scope.md)
- [Configuration and authentication design](docs/configuration.md)
- [Development guide](docs/development.md)
- [Troubleshooting](docs/troubleshooting.md)

## Quick start

### 1. Clone and install

```bash
git clone git@github.com:husky-openclaw/splunk-mcp-server.git
cd splunk-mcp-server
npm install
```

### 2. Create local configuration

```bash
cp .env.example .env.local
```

Fill in real values in `.env.local`.

### 3. Run locally

```bash
npm run dev
```

### 4. Build and run

```bash
npm run build
npm start
```

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `SPLUNK_URL` | Yes | Full Splunk management or Splunk Cloud stack URL |
| `SPLUNK_AUTH_MODE` | Yes | `token` (recommended) or `basic` |
| `SPLUNK_TOKEN` | When `token` auth is used | Scoped Splunk token |
| `SPLUNK_USERNAME` | When `basic` auth is used | Splunk username |
| `SPLUNK_PASSWORD` | When `basic` auth is used | Splunk password |
| `SPLUNK_APP` | No | Default app namespace for scoped operations |
| `SPLUNK_OWNER` | No | Default owner namespace, often `nobody` |
| `SPLUNK_TIMEOUT_MS` | No | Request timeout in milliseconds |
| `SPLUNK_VERIFY_TLS` | No | `true` or `false` for TLS verification |
| `SPLUNK_CA_CERT_PATH` | No | Absolute path to a custom CA bundle |
| `SPLUNK_SEARCH_PREVIEW` | No | Default preview behavior for search results |
| `LOG_LEVEL` | No | `debug`, `info`, `warn`, or `error` |
| `NODE_ENV` | No | `development`, `test`, or `production` |

## Security guidance

- Prefer **token-based auth** over username/password.
- Use a dedicated Splunk service principal with least privilege.
- Never commit `.env.local`, real tokens, passwords, or CA material.
- Keep TLS verification enabled whenever possible.
- In production, the config validator blocks `SPLUNK_VERIFY_TLS=false`.

## MCP client wiring

A typical MCP client entry can look like this:

```json
{
  "mcpServers": {
    "splunk": {
      "command": "node",
      "args": ["dist/index.js"],
      "env": {
        "SPLUNK_URL": "https://splunk.example.com:8089",
        "SPLUNK_AUTH_MODE": "token",
        "SPLUNK_TOKEN": "${SPLUNK_TOKEN}",
        "SPLUNK_APP": "search",
        "SPLUNK_OWNER": "nobody"
      }
    }
  }
}
```

During development you can point the client at the TypeScript entrypoint:

```json
{
  "mcpServers": {
    "splunk": {
      "command": "npx",
      "args": ["tsx", "src/index.ts"],
      "env": {
        "SPLUNK_URL": "https://splunk.example.com:8089",
        "SPLUNK_AUTH_MODE": "token",
        "SPLUNK_TOKEN": "${SPLUNK_TOKEN}"
      }
    }
  }
}
```

## Available tools

### `health_check`
Returns server health, version, and whether Splunk connection settings are present.

### `splunk_search`
Runs a bounded Splunk search with optional time range, preview flag, count, offset, and execution mode.

### `splunk_list_indexes`
Lists indexes visible to the configured Splunk identity.

### `splunk_list_saved_searches`
Lists saved searches within the configured app/owner namespace.

### `splunk_list_apps`
Lists locally installed Splunk apps.

## Development workflow

Common scripts:

```bash
npm run dev
npm run build
npm run check
npm test
```

Implementation guidance:

1. Keep raw Splunk HTTP logic isolated from MCP tool registration.
2. Normalize Splunk responses before returning them to MCP clients.
3. Validate inputs and configuration early.
4. Add tests for config validation, auth handling, and response shaping.
5. Update docs whenever the MCP surface or setup changes.

## Test approach

The test harness uses mocked Splunk responses so the suite can validate behavior without a live Splunk instance on every run.

Current coverage includes:

- config validation for token and basic auth flows
- auth conflict and insecure production TLS rejection
- search response normalization
- saved-search namespace handling
- MCP tool result formatting and structured content

## Usage examples

### Search recent errors

```text
Use the Splunk MCP server to search for error events in the last 15 minutes for index=main and summarize the top sources.
```

### Inspect saved searches

```text
Use the Splunk MCP server to list saved searches in the search app and show which ones are disabled.
```

### Validate connectivity

```text
Use the Splunk MCP server to verify connectivity and report the active Splunk namespace defaults.
```

## Contributing

1. Create a feature branch.
2. Keep changes focused and documented.
3. Run the relevant scripts/tests before opening a PR.
4. Update docs alongside behavior changes.

## License

MIT
