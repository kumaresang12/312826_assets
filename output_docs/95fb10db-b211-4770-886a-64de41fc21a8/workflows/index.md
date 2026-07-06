# AI-driven software development lifecycle automation: multi-agent code generation, packaging, and AWS cloud deployment Documentation — Workflows

<!-- alpha8-narrative:overview -->
## Overview

This page documents 11 request workflows traced through the application, showing the step-by-step execution paths from HTTP endpoints to downstream operations. Each flow captures the sequence of function calls, service interactions, and data transformations that occur when a route is invoked, making it easier to understand how requests propagate through the codebase.

The most complex flows center on `POST /api/build` and `POST /api/query`, both spanning 24 steps from their entry points in `app.py` through build creation and query processing logic. Deployment operations like `POST /api/deploy/rollback` and `POST /api/deploy` involve 11 and 9 steps respectively, while simpler endpoints such as `GET /api/builds/{build_path:path}/presigned` complete in 6 steps. No middleware layers were detected, suggesting these workflows represent direct application logic paths.

Use the table below to trace specific request paths when debugging production issues or onboarding to unfamiliar routes. Each workflow's step count and confidence score help prioritize where to focus attention during incident response or feature work.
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
