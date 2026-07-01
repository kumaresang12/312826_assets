# Module — `api-collection` (LLD)

The `api-collection` directory holds a Bruno HTTP client collection documenting thirteen REST endpoints for the AI-agent-driven application platform's backend service, spanning build generation (`POST /api/build/generate-app`, `Build - With Architecture Docs.bru`), deployment lifecycle (`Deploy - Deploy Build`, `Deploy - Check Status`, `POST /deploy/rollback`), and agent query operations (`POST /api/query`, `Query with File Upload`). This module exhibits zero fan-in and zero fan-out—it is pure external tooling consumed by developers via Bruno, not imported by any other code module in the system. Its isolation confirms the design intent: API specifications live separately from implementation, preventing coupling between documentation and runtime logic.

The public surface enumerates the platform's HTTP contract: endpoints for generating FastAPI apps from product requirements, retrieving S3 presigned URLs, listing builds, deploying and rolling back, querying agents by type, and uploading files alongside queries. No degraded files appear in the fourteen `.bru` specifications, indicating stable, well-documented endpoints. Because the module has no collaborators and no dependent modules, any changes here affect only external API consumers, not internal module boundaries—making this a safe documentation surface to evolve independently of the codebase's layering.

For the full file inventory and per-endpoint purpose statements inside `api-collection`, consult the **Codebase Guide** entry for this module, which details all fourteen Bruno request definitions and their parameter schemas.

_Domain hint: `API testing/documentation collection for an AI-agent-based application generation, build, and deployment platform`_

## Responsibility

Bruno API collection defining HTTP request specifications for interacting with a backend service that generates, builds, deploys, and queries AI-agent-driven FastAPI applications. The collection covers build operations (generating apps from product requirements with optional architecture docs, listing builds, retrieving presigned S3 URLs), deployment lifecycle (deploy, status check, rollback), agent interactions (custom queries, agent-typed queries, advanced/architectural queries, file-upload queries), and service health/discovery endpoints (health check, list agents). This module is isolated in the dependency graph — it is standalone API tooling/documentation consumed externally by developers via the Bruno client, not imported by other code modules.

## At a glance

| Dimension | Value |
|---|---|
| Files | 14 |
| Public surface | 13 symbol(s) |
| Collaborators | 0 |
| Fan-in | 0 module(s) |
| Fan-out | 0 module(s) |

## Public surface

- `POST /api/build/generate-app`
- `Build - Get Presigned URLs`
- `Build - List Builds`
- `POST /api/build (with architecture docs)`
- `POST /api/query`
- `Deploy - Check Status`
- `Deploy - Deploy Build`
- `POST /deploy/rollback`
- `Health Check`
- `GET /agents`
- `POST /agent/query`
- `Query with File Upload`
- `bruno.json`

## Files in this module

| File | Purpose | Exports |
|---|---|---|
| `api-collection/Build - Generate App.bru` | Defines an API endpoint specification for generating a complete FastAPI application from product… | `POST /api/build/generate-app` |
| `api-collection/Build - Get Presigned URLs.bru` | This file defines an HTTP GET request configuration to retrieve presigned URLs for accessing buil… | `Build - Get Presigned URLs` |
| `api-collection/Build - List Builds.bru` | Defines an API endpoint specification for retrieving a list of builds with optional project-based… | `Build - List Builds` |
| `api-collection/Build - With Architecture Docs.bru` | Defines an HTTP POST request configuration for generating an application from product requirement… | `POST /api/build`, `success`, `build_number`, … (+11) |
| `api-collection/Custom Query.bru` | Defines an HTTP POST request configuration for submitting custom queries to the API endpoint. Thi… | `POST /api/query` |
| `api-collection/Deploy - Check Status.bru` | Defines an HTTP GET request endpoint configuration for checking the status of a deployment. This… | `Deploy - Check Status` |
| `api-collection/Deploy - Deploy Build.bru` | Defines an HTTP POST request configuration for deploying a build to a cloud environment. This fil… | `Deploy Build POST request` |
| `api-collection/Deploy - Rollback.bru` | Defines an HTTP POST endpoint configuration for rolling back a deployed service to a previous ver… | `POST /deploy/rollback` |
| `api-collection/Health Check.bru` | Defines an HTTP API endpoint configuration for performing a health check on the service. This Bru… | `Health Check` |
| `api-collection/List Agents.bru` | Defines an HTTP GET endpoint configuration to retrieve a list of available agents from the API. T… | `GET /agents` |
| `api-collection/Query with Advanced Options.bru` | Defines an HTTP POST endpoint configuration for querying an agent with advanced architectural opt… | `POST /agent/query endpoint configuration` |
| `api-collection/Query with Agent Type.bru` | Defines an HTTP POST API endpoint configuration for querying an agent with a specified agent type… | `POST /agent/query`, `agent_type parameter`, `stream parameter`, … (+1) |
| `api-collection/Query with File Upload.bru` | Defines an HTTP POST endpoint configuration for querying an AI agent with file upload capability,… | `Query with File Upload` |
| `api-collection/bruno.json` | Configuration file for Bruno API collection, specifying metadata such as collection name ('API Co… | — |


---

**Related surfaces.** [Codebase Guide entry](../../guide/modules/api__collection.md) · [LLD overview](../index.md) · [HLD Components](../../hld/components.md)
