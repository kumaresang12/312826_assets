# Module — `api-collection` (LLD)

The `api-collection` module resides at the project root and holds a Bruno HTTP collection that mirrors the platform's REST API surface. With zero fan-in and zero fan-out, this is a pure leaf module—no other module imports from it, and it consumes no internal code. Its 12-item public surface spans build generation (`POST /build/generate-app`, `POST /api/build/with-architecture-docs`), deployment lifecycle (`POST /deploy`, `GET /deployments/:deploymentId/status`, `POST /rollback`), agent interaction (`POST /api/agent/query`, `POST /api/agent/custom-query`, `GET /api/agents`), and a health check, with `bruno.json` configuring the collection itself. Each `.bru` file—such as `Build - Generate App.bru` or `Custom Query.bru`—specifies one HTTP request, making the collection executable as a manual test harness rather than a code dependency.

Because `api-collection` has no collaborators and no dependents, it occupies a side channel in the architecture: changes here do not propagate through the codebase, and the collection will drift unless kept in sync with backend route handlers by hand. For readers tracing request flow from client to server, this module provides the expected payloads and response shapes but not the implementation. The Codebase Guide entry for `api-collection` enumerates all 14 `.bru` files and explains how the collection is structured across functional areas.

_Domain hint: `API testing/documentation collection for an AI-agent-driven application build, deployment, and query platform`_

## Responsibility

This module is a Bruno API collection that documents and provides executable HTTP request specifications for the platform's REST API. It covers endpoints across several functional areas: build generation (`/build/generate-app`, `/api/build/with-architecture-docs`, `/api/builds`, presigned URL retrieval), deployment lifecycle (deploy, status check, rollback), agent interaction (list agents, query variants with agent type, advanced options, file upload, and custom queries), and a basic health check. It serves as both API documentation and a manual testing harness, with `bruno.json` providing the collection-level configuration. The module is isolated in the dependency graph — it produces no code consumed by other modules but mirrors the public HTTP surface of the backend.

## At a glance

| Dimension | Value |
|---|---|
| Files | 14 |
| Public surface | 12 symbol(s) |
| Collaborators | 0 |
| Fan-in | 0 module(s) |
| Fan-out | 0 module(s) |

## Public surface

- `POST /build/generate-app`
- `GET /build/presigned-urls`
- `GET /api/builds`
- `POST /api/build/with-architecture-docs`
- `POST /api/agent/custom-query`
- `GET /deployments/:deploymentId/status`
- `POST /deploy`
- `POST /rollback`
- `GET /health`
- `GET /api/agents`
- `POST /api/agent/query (advanced options, agent type, file upload variants)`
- `bruno.json`

## Files in this module

| File | Purpose | Exports |
|---|---|---|
| `api-collection/Build - Generate App.bru` | Defines an HTTP POST endpoint specification for generating a complete FastAPI application from pr… | `POST /build/generate-app`, `success`, `build_number`, … (+11) |
| `api-collection/Build - Get Presigned URLs.bru` | Defines an HTTP GET endpoint specification for retrieving presigned URLs to access build artifact… | `Build - Get Presigned URLs` |
| `api-collection/Build - List Builds.bru` | Defines an HTTP GET API endpoint specification for listing all builds in the system, with optiona… | `GET /api/builds`, `projectName query parameter` |
| `api-collection/Build - With Architecture Docs.bru` | Defines an HTTP POST endpoint specification for building a FastAPI application with architecture… | `POST /api/build/with-architecture-docs` |
| `api-collection/Custom Query.bru` | Defines an HTTP POST endpoint specification for executing custom queries against the agent system… | `POST /api/agent/custom-query` |
| `api-collection/Deploy - Check Status.bru` | Defines an HTTP GET endpoint specification for checking the deployment status by querying a speci… | `GET /deployments/:deploymentId/status` |
| `api-collection/Deploy - Deploy Build.bru` | This file defines an HTTP POST API endpoint specification for deploying a build to a specified en… | `Deploy Build endpoint` |
| `api-collection/Deploy - Rollback.bru` | Defines an HTTP POST API endpoint configuration for rolling back a deployment. The request uses m… | `POST /rollback deployment endpoint` |
| `api-collection/Health Check.bru` | Defines a Bruno API collection request for performing a health check against the API endpoint. Th… | `Health Check` |
| `api-collection/List Agents.bru` | Defines an HTTP GET request configuration for retrieving a list of available agents from the API.… | `GET /api/agents` |
| `api-collection/Query with Advanced Options.bru` | Defines an HTTP POST request configuration for querying an agent with advanced options such as me… | `Query with Advanced Options` |
| `api-collection/Query with Agent Type.bru` | Defines a Bruno API collection request that queries an agent via HTTP POST. It specifies the agen… | `Query with Agent Type.bru` |
| `api-collection/Query with File Upload.bru` | Defines a Bruno API collection request for querying an agent with file upload capability. This re… | `Query with File Upload POST request configuration` |
| `api-collection/bruno.json` | Defines the Bruno API collection configuration, specifying the collection version, name, and file… | — |


---

**Related surfaces.** [Codebase Guide entry](../../guide/modules/api__collection.md) · [LLD overview](../index.md) · [HLD Components](../../hld/components.md)
