# Splunk MCP Server

Model Context Protocol server for Splunk search and metadata operations.

## Status

This repository now includes a minimal TypeScript MCP server skeleton that starts over stdio, exposes a health check tool, and provides an extension-friendly project layout.

## Features

- TypeScript project scaffolding with build/dev scripts
- MCP server entrypoint using `@modelcontextprotocol/sdk`
- Stdio transport startup flow for local MCP clients
- Structured stderr logging with configurable log levels
- Simple health status utility and `health_check` tool
- Example prompt registration for future Splunk workflows

## Getting started

### Prerequisites

- Node.js 20+
- npm

### Install

```bash
npm install
```

### Run in development

```bash
npm run dev
```

### Build

```bash
npm run build
```

### Start compiled server

```bash
npm start
```

## Environment variables

- `LOG_LEVEL`: `debug`, `info`, `warn`, or `error` (default: `info`)
- `MCP_SERVER_NAME`: Override the advertised MCP server name
- `MCP_SERVER_VERSION`: Override the advertised MCP server version
- `SPLUNK_BASE_URL`: Optional Splunk base URL; used to report whether Splunk is configured

## Suggested next steps

- Add Splunk authentication and connection management
- Implement search and metadata tools
- Add tests around config loading, health status, and tool behavior
- Expand prompts/resources for common Splunk use cases
