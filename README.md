# Splunk MCP Server

Model Context Protocol server for Splunk search and metadata operations.

## Features

- `splunk_search`: execute Splunk searches with pagination, time bounds, and selectable execution mode
- `splunk_list_indexes`: list indexes with `count` / `offset`
- `splunk_list_saved_searches`: list saved searches from a configurable namespace
- `splunk_list_apps`: list installed apps with pagination

## Configuration

Set these environment variables before starting the server:

- `SPLUNK_BASE_URL` - e.g. `https://splunk.example.com:8089`
- `SPLUNK_USERNAME`
- `SPLUNK_PASSWORD`
- `SPLUNK_OWNER` (optional, defaults to `nobody`)
- `SPLUNK_APP` (optional, defaults to `search`)
- `SPLUNK_SEARCH_PREVIEW` (optional, defaults to `false`)

## Development

```bash
npm install
npm run build
npm test
```

## Running

```bash
npm run build
SPLUNK_BASE_URL=https://splunk.example.com:8089 \
SPLUNK_USERNAME=admin \
SPLUNK_PASSWORD=changeme \
node dist/index.js
```
