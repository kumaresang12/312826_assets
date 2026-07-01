# AI-driven software delivery automation — natural-language requirements to generated, built, and cloud-deployed applications Documentation — Workflows

<!-- alpha8-narrative:overview -->
## Overview

This page maps request flows through the application's API endpoints, tracing the execution path from route entry to completion. The analysis has identified 11 distinct workflow sequences, each representing how the system processes a specific HTTP request through its handler functions and dependencies.

The most complex flows center on `POST /api/build` and `POST /api/query`, both involving 24 execution steps from their entry points in `app.py::create_build` and `app.py::process_query` respectively. Deployment operations follow different complexity patterns, with `POST /api/deploy/rollback` requiring 11 steps while the primary `POST /api/deploy` completes in 9. Simpler retrieval endpoints like `GET /api/builds/{build_path:path}/presigned` trace through only 6 steps.

The sequences below break down each route's execution chain, showing which functions call which dependencies and in what order. Use these flows to understand request lifecycles when debugging timeout issues, tracing error propagation, or identifying performance bottlenecks in specific endpoints.
<!-- /alpha8-narrative:overview -->
8 sequence diagram(s) rendered out of 11 route(s).
3 route(s) had no actionable flow — see their per-route pages for the raw call-edge audit and an honest gap explanation.

Each row links to a per-route page with a Mermaid `sequenceDiagram` block, participant attribution, and a step-by-step table with file:line citations.

## agents

| Method | Path | Status | Hops | Weakest conf. | Source |
|---|---|---|---|---|---|
| `GET` | [/agents](flows/get__agents.md) | rendered | 1 | 0.50 | `app.py:213` |

## api

| Method | Path | Status | Hops | Weakest conf. | Source |
|---|---|---|---|---|---|
| `GET` | [/api/agents](flows/get__api_agents.md) | no actionable flow | 0 | — | `app.py:230` |
| `POST` | [/api/build](flows/post__api_build.md) | rendered | 7 | 0.50 | `app.py:309` |
| `GET` | [/api/builds](flows/get__api_builds.md) | no actionable flow | 0 | — | `app.py:379` |
| `GET` | [/api/builds/{build_path:path}/presigned](flows/get__api_builds_build_path_path_presigned.md) | rendered | 1 | 0.50 | `app.py:439` |
| `POST` | [/api/deploy](flows/post__api_deploy.md) | rendered | 3 | 0.50 | `app.py:393` |
| `POST` | [/api/deploy/rollback](flows/post__api_deploy_rollback.md) | rendered | 5 | 0.50 | `app.py:480` |
| `GET` | [/api/deploy/{deployment_id}/status](flows/get__api_deploy_deployment_id_status.md) | rendered | 2 | 0.50 | `app.py:457` |
| `GET` | [/api/health](flows/get__api_health.md) | no actionable flow | 0 | — | `app.py:219` |
| `POST` | [/api/query](flows/post__api_query.md) | rendered | 9 | 0.50 | `app.py:241` |

## untagged

| Method | Path | Status | Hops | Weakest conf. | Source |
|---|---|---|---|---|---|
| `GET` | [/](flows/get.md) | rendered | 1 | 0.50 | `app.py:207` |
