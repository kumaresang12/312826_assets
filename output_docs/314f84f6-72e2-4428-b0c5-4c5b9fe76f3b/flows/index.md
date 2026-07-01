# AI-driven software delivery automation — natural-language requirements to generated, built, and cloud-deployed applications Documentation — Workflows

8 sequence diagram(s) rendered out of 11 route(s).
3 route(s) had no actionable flow — see their per-route pages for the raw call-edge audit and an honest gap explanation.

Each row links to a per-route page with a Mermaid `sequenceDiagram` block, participant attribution, and a step-by-step table with file:line citations.

## agents

| Method | Path | Status | Hops | Weakest conf. | Source |
|---|---|---|---|---|---|
| `GET` | [/agents](get__agents.md) | rendered | 1 | 0.50 | `app.py:213` |

## api

| Method | Path | Status | Hops | Weakest conf. | Source |
|---|---|---|---|---|---|
| `GET` | [/api/agents](get__api_agents.md) | no actionable flow | 0 | — | `app.py:230` |
| `POST` | [/api/build](post__api_build.md) | rendered | 7 | 0.50 | `app.py:309` |
| `GET` | [/api/builds](get__api_builds.md) | no actionable flow | 0 | — | `app.py:379` |
| `GET` | [/api/builds/{build_path:path}/presigned](get__api_builds_build_path_path_presigned.md) | rendered | 1 | 0.50 | `app.py:439` |
| `POST` | [/api/deploy](post__api_deploy.md) | rendered | 3 | 0.50 | `app.py:393` |
| `POST` | [/api/deploy/rollback](post__api_deploy_rollback.md) | rendered | 5 | 0.50 | `app.py:480` |
| `GET` | [/api/deploy/{deployment_id}/status](get__api_deploy_deployment_id_status.md) | rendered | 2 | 0.50 | `app.py:457` |
| `GET` | [/api/health](get__api_health.md) | no actionable flow | 0 | — | `app.py:219` |
| `POST` | [/api/query](post__api_query.md) | rendered | 9 | 0.50 | `app.py:241` |

## untagged

| Method | Path | Status | Hops | Weakest conf. | Source |
|---|---|---|---|---|---|
| `GET` | [/](get.md) | rendered | 1 | 0.50 | `app.py:207` |
