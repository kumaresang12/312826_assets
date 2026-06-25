# AI-driven software development lifecycle automation: multi-agent code generation, packaging, and AWS cloud deployment Documentation — API Reference

<!-- alpha8-narrative:overview -->
## Overview

This page documents the HTTP API exposed by the FastAPI application, which surfaces 11 distinct endpoints for managing agents, builds, and deployments. The API follows REST conventions and provides both read and write operations across its resource types.

The core workflow flows through `/api/agents` for listing available agents, `/api/build` for triggering new builds, and `/api/deploy` for promoting builds to environments. Notable is the `/api/deploy/rollback` endpoint, which handles reverting deployments when issues arise. The `/api/builds/{build_path:path}/presigned` route generates signed URLs for accessing build artifacts stored externally. A root `/` endpoint and a duplicate `/agents` route suggest some frontend integration alongside the programmatic API.

Use the tables below to explore parameter schemas, response types, and authentication requirements for each endpoint. Routes are grouped by resource to help you quickly locate the operations relevant to your integration work.
<!-- /alpha8-narrative:overview -->
11 endpoints across 3 tag(s). OpenAPI 3.1 spec at [`openapi.yaml`](openapi.yaml).

## agents

| Method | Path | Summary | Auth | Source |
|---|---|---|---|---|
| `GET` | [`/agents`](routes/get__agents.md) | Serve multi-agent test frontend. | — | `app.py:213` |

## api

| Method | Path | Summary | Auth | Source |
|---|---|---|---|---|
| `GET` | [`/api/agents`](routes/get__api_agents.md) | List available agent types and the current default. | — | `app.py:230` |
| `POST` | [`/api/build`](routes/post__api_build.md) | Generate application code from product requirements and upload build to S3. | — | `app.py:309` |
| `GET` | [`/api/builds`](routes/get__api_builds.md) | List available builds in S3. | — | `app.py:379` |
| `GET` | [`/api/builds/{build_path:path}/presigned`](routes/get__api_builds_build_path_path_presigned.md) | Generate a presigned S3 URL for a specific build directory listing. | — | `app.py:439` |
| `POST` | [`/api/deploy`](routes/post__api_deploy.md) | Deploy a build from S3 to the target container service (ECS). | — | `app.py:393` |
| `POST` | [`/api/deploy/rollback`](routes/post__api_deploy_rollback.md) | Rollback to the previous stable deployment. | — | `app.py:480` |
| `GET` | [`/api/deploy/{deployment_id}/status`](routes/get__api_deploy_deployment_id_status.md) | Check the status of a running deployment. | — | `app.py:457` |
| `GET` | [`/api/health`](routes/get__api_health.md) | Health check. | — | `app.py:219` |
| `POST` | [`/api/query`](routes/post__api_query.md) | Process user query with optional file uploads and advanced options. | — | `app.py:241` |

## untagged

| Method | Path | Summary | Auth | Source |
|---|---|---|---|---|
| `GET` | [`/`](routes/get.md) | Serve main frontend. | — | `app.py:207` |
