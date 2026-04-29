# Splunk MCP Server

Model Context Protocol server for Splunk search and metadata operations.

## Authentication and configuration

This repository uses an environment-based configuration model for Splunk Enterprise and Splunk Cloud connectivity.

Quick start:
1. Copy `.env.example` to `.env.local`.
2. Set `SPLUNK_URL` to your Splunk management or cloud stack URL.
3. Choose `SPLUNK_AUTH_MODE=token` (recommended) or `basic`.
4. Provide only the matching credentials for the chosen auth mode.
5. Keep TLS verification enabled unless you are in a trusted local-only lab.

Included artifacts:
- `.env.example`
- `src/config/schema.json`
- `src/config/index.js`
- `src/config/index.d.ts`
- `docs/configuration.md`

See [docs/configuration.md](docs/configuration.md) for the full design, secrets guidance, and local-vs-production recommendations.
