# Module — `api-collection`

_Domain hint: `API testing/documentation collection for an AI-agent-based application generation, build, and deployment platform`_

## Responsibility

Bruno API collection defining HTTP request specifications for interacting with a backend service that generates, builds, deploys, and queries AI-agent-driven FastAPI applications. The collection covers build operations (generating apps from product requirements with optional architecture docs, listing builds, retrieving presigned S3 URLs), deployment lifecycle (deploy, status check, rollback), agent interactions (custom queries, agent-typed queries, advanced/architectural queries, file-upload queries), and service health/discovery endpoints (health check, list agents). This module is isolated in the dependency graph — it is standalone API tooling/documentation consumed externally by developers via the Bruno client, not imported by other code modules.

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

See also: [Modules index](index.md) — every module in this run.
