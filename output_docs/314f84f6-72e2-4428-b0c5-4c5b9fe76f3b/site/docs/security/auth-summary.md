# AI-driven software delivery automation — natural-language requirements to generated, built, and cloud-deployed applications Documentation — Auth summary

Distribution of authentication mechanisms across the API surface. Detected from each handler's decorator / dependency / middleware (see `RouteAuth.evidence` in the static-analysis artifact for the concrete file:line that triggered the classification).

## Protection ratio

- **0** of 11 routes require auth.
- **11** are explicitly open (no auth detected).

## Unauthenticated routes

Routes that the scanner could not match against any auth decorator / dependency / middleware. Verify each one is intentionally public — health checks, OAuth callback URLs, and documentation endpoints belong here; user-data routes do not.

| Method | Path | Source |
|---|---|---|
| `GET` | [`/`](../api/get.md) | `app.py:207` |
| `GET` | [`/agents`](../api/get__agents.md) | `app.py:213` |
| `GET` | [`/api/agents`](../api/get__api_agents.md) | `app.py:230` |
| `POST` | [`/api/build`](../api/post__api_build.md) | `app.py:309` |
| `GET` | [`/api/builds`](../api/get__api_builds.md) | `app.py:379` |
| `GET` | [`/api/builds/{build_path:path}/presigned`](../api/get__api_builds_build_path_path_presigned.md) | `app.py:439` |
| `POST` | [`/api/deploy`](../api/post__api_deploy.md) | `app.py:393` |
| `POST` | [`/api/deploy/rollback`](../api/post__api_deploy_rollback.md) | `app.py:480` |
| `GET` | [`/api/deploy/{deployment_id}/status`](../api/get__api_deploy_deployment_id_status.md) | `app.py:457` |
| `GET` | [`/api/health`](../api/get__api_health.md) | `app.py:219` |
| `POST` | [`/api/query`](../api/post__api_query.md) | `app.py:241` |
