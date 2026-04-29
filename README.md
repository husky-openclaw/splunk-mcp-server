# Splunk MCP Server

Model Context Protocol server for Splunk search and metadata operations.

## Test strategy

This repository is still at a scaffold stage, so the test suite focuses on the most stable integration seam: translating Splunk REST responses into MCP-friendly results.

The tests added here use mocked `fetch` responses and fixture payloads to cover:
- search job export requests
- index metadata listing
- Splunk authentication/error propagation
- MCP tool response formatting

Run the suite with:

```bash
npm test
```
