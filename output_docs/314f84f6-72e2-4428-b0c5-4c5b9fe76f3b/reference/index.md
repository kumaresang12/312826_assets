# AI-driven software delivery automation — natural-language requirements to generated, built, and cloud-deployed applications Documentation — API Reference

<!-- alpha8-narrative:overview -->
## Overview

This page documents the HTTP API surface of a FastAPI application that manages agent builds and deployments. The service exposes 11 endpoints spanning read operations, build triggers, and deployment controls, all detected through FastAPI route definitions in the codebase.

The API centers on two primary workflows: building agents via `POST /api/build` and deploying them through `POST /api/deploy`, with rollback support at `POST /api/deploy/rollback`. Several endpoints provide read access to agent metadata and build artifacts, including `GET /api/agents` for listing agents and `GET /api/builds/{build_path:path}/presigned` for retrieving signed URLs to build outputs. A root endpoint at `GET /` likely serves a landing page or health check.

Use the tables below to explore each endpoint's parameters, request schemas, and response structures. Where OpenAPI documentation is available, you'll find additional detail on authentication requirements and example payloads.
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
