# Splunk MCP Server Scope and Use Cases

## Purpose

The Splunk MCP Server gives LLM agents a safe, predictable way to query Splunk and inspect Splunk metadata through the Model Context Protocol (MCP). The first release should focus on the smallest set of high-value workflows that let an assistant answer operational questions, explore data sources, and guide users toward the next action without turning the server into a full Splunk administration surface.

## Problem Statement

Splunk is powerful, but it is not naturally shaped for conversational agents:

- SPL is specialized and easy to misuse.
- Important context is split across searches, indexes, sourcetypes, saved searches, and knowledge objects.
- Interactive troubleshooting often starts with metadata discovery before a precise search is possible.
- Authentication, permissions, and result volume need strong guardrails when exposed to an LLM.

This server should bridge that gap by exposing a constrained set of read-oriented capabilities with clear auth assumptions and safe operational defaults.

## Target Users

The initial audience is:

- Platform and site reliability engineers
- Security analysts
- Support and operations teams
- Internal tooling teams embedding Splunk access into an AI assistant

These users already have Splunk access, but want faster investigation loops through MCP-compatible clients.

## First-Release Product Goal

Enable an MCP client to do three things reliably:

1. Discover what Splunk data and saved artifacts are available.
2. Run bounded searches and inspect results.
3. Use metadata context to refine follow-up searches.

If the first release can do those well, it creates a solid base for future expansion.

## In-Scope Capabilities for v1

### 1. Search execution

Support read-only execution of Splunk searches with pragmatic limits:

- Run ad hoc SPL queries
- Support time range inputs
- Return structured search results suitable for LLM consumption
- Surface search job status when needed for longer-running queries
- Enforce limits on rows, runtime, and payload size

### 2. Metadata discovery

Support discovery workflows that help a user form or narrow a query:

- List indexes visible to the authenticated user
- List sourcetypes, hosts, and other core searchable metadata when available through Splunk APIs
- Inspect saved searches or reports that can guide investigation
- Surface field information or schema-like hints where practical

### 3. Server-side safety and usability controls

The server should normalize Splunk behavior for MCP consumers:

- Consistent tool inputs and outputs
- Clear error handling for invalid SPL, auth failures, and Splunk-side limits
- Pagination or truncation behavior that is explicit to the client
- Sensible defaults for time ranges and result counts
- Protection against unbounded or obviously risky queries

### 4. Deployment compatibility

v1 should work against the common Splunk environments teams are most likely to use:

- Splunk Enterprise
- Splunk Cloud Platform, assuming the relevant REST/search APIs are available to the tenant and credentials

## Core Use Cases

### Use case 1: Investigate a production incident

A user asks an AI assistant to investigate elevated error rates. The assistant should be able to:

1. Identify likely indexes or sourcetypes.
2. Run a bounded search over a recent window.
3. Summarize the dominant errors, affected hosts, and time trends.
4. Follow up with narrower queries based on discovered fields.

### Use case 2: Explore an unfamiliar Splunk environment

A new team member or agent integration needs to understand what data exists. The server should let the client:

1. List available indexes.
2. Inspect sourcetypes or hosts.
3. Review saved searches or reports that reveal team conventions.
4. Form an initial query without requiring the human to know the environment up front.

### Use case 3: Answer operational questions quickly

Examples:

- “Show recent login failures in the last 4 hours.”
- “Which hosts are producing nginx logs?”
- “What saved searches mention payment-service errors?”

The assistant should be able to answer these using a combination of metadata lookup and bounded search tools.

### Use case 4: Support guided troubleshooting

When a first query is too broad, empty, or noisy, the assistant should refine the investigation by:

- Suggesting narrower time windows
- Switching indexes or sourcetypes
- Checking whether expected fields exist
- Reusing a saved search as a starting point

## Key Workflows

### Workflow A: Search from scratch

1. User describes a question in natural language.
2. MCP client converts it into one or more server tool calls.
3. Server optionally discovers relevant metadata first.
4. Server executes a bounded search.
5. Client summarizes results and asks follow-up questions if needed.

### Workflow B: Metadata-first exploration

1. User asks what data is available.
2. Client requests indexes, sourcetypes, hosts, or saved searches.
3. Server returns concise structured metadata.
4. Client proposes next-step searches.

### Workflow C: Investigate from a known saved search

1. User references an existing saved search or report.
2. Client locates it through metadata tools.
3. Client uses that artifact as context for an ad hoc follow-up search.
4. Server returns bounded results for interpretation.

## First-Release Boundaries

To keep v1 focused and dependable, the release should deliberately stop short of full Splunk parity.

### Included in v1

- Read-only search and metadata operations
- Authenticated access using existing Splunk credentials or tokens
- Results formatted for AI/client consumption rather than raw human UI parity
- Basic safeguards around runtime, payload size, and query shape

### Deferred until later

- Rich administrative write operations
- Complex lifecycle management of search jobs beyond what is necessary for bounded execution
- Broad knowledge object management (create/update/delete)
- Dashboard editing or rendering
- Alert creation, mutation, or acknowledgment workflows
- User, role, app, or index administration

## Non-Goals

The server is **not** trying to be any of the following in v1:

- A replacement for the Splunk web UI
- A full SPL authoring assistant with no guardrails
- A general-purpose Splunk admin API wrapper
- A bulk export or ETL system
- A long-running analytics orchestration engine
- A bypass around Splunk RBAC, tenancy, or search limits

## Supported Splunk Environments

### Supported target environments

- **Splunk Enterprise** with REST API and search access enabled for the configured account
- **Splunk Cloud Platform** where the same capabilities are available for the configured tenant and role

### Assumptions

- The deployment exposes the REST endpoints needed for search and metadata access.
- The configured credentials already have the permissions required for visible indexes, saved searches, and search execution.
- Network connectivity between the MCP server and Splunk is already handled by the deploying team.

### Out of scope for initial compatibility claims

- Legacy or heavily customized Splunk deployments with nonstandard API behavior
- Unsupported private endpoints
- Federated or highly specialized deployments unless they work through the same standard API surface without extra server logic

## API and Authentication Assumptions

### API assumptions

The implementation should assume a REST-first integration model:

- Search execution ultimately maps to Splunk search APIs and/or search job APIs.
- Metadata discovery maps to stable Splunk REST resources where possible.
- Tool contracts should hide Splunk-specific transport details from the MCP client.

### Authentication assumptions

The server should support one or both of these common approaches:

- Session or username/password based authentication handled server-side
- Token-based authentication, including Splunk Cloud-compatible token flows where available

### Auth and security posture

- The MCP server acts only within the privileges of the configured Splunk identity.
- The server must not elevate permissions beyond what Splunk already grants.
- Secrets should be supplied through environment or deployment configuration, not tool arguments.
- Server logs and tool responses should avoid leaking credentials or sensitive internal headers.

## Result and Safety Constraints

v1 should define explicit operational guardrails such as:

- Default time window when one is not supplied
- Maximum result count per call
- Maximum payload size returned to the client
- Maximum search runtime or wait time
- Query validation or rejection for clearly unsafe or unsupported patterns

These limits should be documented and consistent so client behavior is predictable.

## Success Criteria for v1

The first release is successful if a client can reliably:

- Discover relevant Splunk data sources
- Run bounded searches without surprising failures
- Interpret results in a structured way
- Stay within Splunk auth and resource limits
- Handle common incident-investigation and data-discovery scenarios

## Open Questions for Implementation

These do not block the scope definition, but should be answered during implementation:

- Which metadata endpoints are guaranteed across Splunk Enterprise and Splunk Cloud?
- Should long-running searches be fully synchronous, partially asynchronous, or exposed as polling-friendly MCP tools?
- What exact search restrictions should the server enforce in v1?
- How should large tabular results be summarized or truncated for LLM use?
- Which auth modes will be supported on day one versus documented as future work?
