# Splunk MCP Server

Model Context Protocol (MCP) server for Splunk search and metadata operations.

This repository is intended to expose a safe, developer-friendly MCP surface for querying Splunk, inspecting metadata, and wiring Splunk into MCP-compatible clients.

## What this project is for

The server is designed to sit between an MCP client and a Splunk deployment so the client can:

- run Splunk searches
- inspect Splunk metadata
- work with app- or owner-scoped operations
- use predictable JSON responses instead of raw Splunk REST payloads

## Repository status

This repository is being assembled in focused feature branches. At the time of writing, the docs below describe the expected developer workflow and configuration that the project is standardizing on:

- **Node.js 20+**
- **TypeScript** for source code
- **`npm run dev`** for local development
- **`npm run build`** and **`npm start`** for production-style runs
- **environment-based Splunk configuration** via a local env file

If you are reading this on a branch that does not yet include the full runtime implementation, use this README as the onboarding guide for the merged project shape.

## Quick start

### 1. Clone and install

```bash
git clone git@github.com:husky-openclaw/splunk-mcp-server.git
cd splunk-mcp-server
npm install
```

### 2. Create local configuration

Copy the example environment file and fill in real values:

```bash
cp .env.example .env.local
```

Example configuration:

```env
SPLUNK_URL=https://splunk.example.com:8089
SPLUNK_AUTH_MODE=token
SPLUNK_TOKEN=replace-with-splunk-token
SPLUNK_APP=search
SPLUNK_OWNER=nobody
SPLUNK_TIMEOUT_MS=30000
SPLUNK_VERIFY_TLS=true
NODE_ENV=development
```

For username/password auth instead of tokens:

```env
SPLUNK_AUTH_MODE=basic
SPLUNK_USERNAME=svc-mcp
SPLUNK_PASSWORD=replace-with-password
```

### 3. Run locally

Development mode:

```bash
npm run dev
```

Build the project:

```bash
npm run build
```

Run the built server:

```bash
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
| `NODE_ENV` | No | Normal Node environment flag |

## Security guidance

- Prefer **token-based auth** over username/password.
- Use a **dedicated service principal** with the smallest viable Splunk permissions.
- Never commit `.env.local`, real tokens, passwords, or internal CA material.
- Keep TLS verification enabled unless you are working in a controlled local test setup.
- If you must trust a private CA, use `SPLUNK_CA_CERT_PATH` instead of disabling verification.

## Connecting the server to an MCP client

Most MCP clients launch local servers as a command plus optional environment variables. A typical client entry looks like this:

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

During active development, you may instead point the client at the TypeScript entrypoint via `tsx`:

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

Adjust the command path for your client and local install layout.

## Expected project layout

As the implementation lands, the project is expected to follow a conventional layout similar to:

```text
.
├── .env.example
├── README.md
├── docs/
├── package.json
├── src/
│   ├── index.ts
│   ├── config/
│   ├── splunk/
│   └── tools/
└── test/
```

## Developer workflow

### Install dependencies

```bash
npm install
```

### Common scripts

```bash
npm run dev
npm run build
npm run check
npm test
```

If your branch does not yet include all of these scripts, align your changes with the package-level conventions already introduced in the implementation branches.

### Making changes safely

1. Add or update configuration parsing first.
2. Keep raw Splunk HTTP logic isolated from MCP tool handlers.
3. Normalize Splunk responses before returning them to MCP clients.
4. Prefer explicit input validation and useful error messages.
5. Add tests for config validation, auth handling, and response shaping.

## Extending the server

When adding a new capability:

1. **Decide the MCP surface area**
   - What tool or resource should exist?
   - What inputs should it accept?
   - What output shape is easiest for an LLM or client to consume?

2. **Add or update Splunk client logic**
   - Isolate REST calls in a dedicated Splunk module.
   - Keep auth, namespace, and timeout handling centralized.

3. **Wrap the behavior in MCP-friendly contracts**
   - Validate inputs before any Splunk request.
   - Return concise, structured output.
   - Avoid leaking irrelevant transport details.

4. **Document the new behavior**
   - Update this README if setup or usage changes.
   - Add examples for the new tool or capability.

See [`docs/development.md`](docs/development.md) for more implementation guidance and [`docs/troubleshooting.md`](docs/troubleshooting.md) for common issues.

## Usage examples

Exact tool names may evolve with the implementation, but these are the kinds of MCP interactions this server is expected to support.

### Example: search recent errors

**Intent:** ask the MCP client to run a scoped Splunk search for recent errors.

Example prompt to an MCP-capable assistant:

```text
Use the Splunk MCP server to search for error events in the last 15 minutes for index=main and summarize the top sources.
```

### Example: inspect saved searches

```text
Use the Splunk MCP server to list saved searches in the search app and show which ones are disabled.
```

### Example: validate connectivity

```text
Use the Splunk MCP server to verify connectivity and report the active Splunk namespace defaults.
```

## Troubleshooting

### `401 Unauthorized`

- Check whether `SPLUNK_AUTH_MODE` matches the credentials you provided.
- Verify the token is still valid and scoped correctly.
- Confirm the Splunk instance accepts the auth method you configured.

### TLS or certificate failures

- Keep `SPLUNK_VERIFY_TLS=true` whenever possible.
- If your org uses an internal CA, set `SPLUNK_CA_CERT_PATH`.
- Avoid turning TLS verification off except for controlled local debugging.

### Connection timeouts

- Verify the host and port in `SPLUNK_URL`.
- Check network access from the machine running the MCP server.
- Increase `SPLUNK_TIMEOUT_MS` if the environment is slow.

### Namespace surprises

- Confirm `SPLUNK_APP` and `SPLUNK_OWNER` are set correctly.
- Remember that some Splunk objects are app-scoped or owner-scoped.

### `npm run dev` or `npm run build` fails

- Make sure you are using Node.js 20 or newer.
- Reinstall dependencies with `npm install`.
- Check whether you are on a partially assembled branch that does not yet include the full runtime files.

## Contributing

1. Create a feature branch.
2. Keep changes focused and documented.
3. Validate the relevant scripts and tests before opening a PR.
4. Update docs alongside behavior changes.

## License

MIT
