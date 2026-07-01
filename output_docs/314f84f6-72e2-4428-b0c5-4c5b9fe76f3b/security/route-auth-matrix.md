# AI-driven software delivery automation — natural-language requirements to generated, built, and cloud-deployed applications Documentation — Route auth matrix

Every route in the system, ordered by protection state (open routes first — they're the audit priority), then by path. Each row links back to the per-route reference page.

| Auth | Method | Path | Mechanism | Source |
|---|---|---|---|---|
| 🔓 open | `GET` | [`/`](../reference/routes/get.md) | `—` | `app.py:207` |
| 🔓 open | `GET` | [`/agents`](../reference/routes/get__agents.md) | `—` | `app.py:213` |
| 🔓 open | `GET` | [`/api/agents`](../reference/routes/get__api_agents.md) | `—` | `app.py:230` |
| 🔓 open | `POST` | [`/api/build`](../reference/routes/post__api_build.md) | `—` | `app.py:309` |
| 🔓 open | `GET` | [`/api/builds`](../reference/routes/get__api_builds.md) | `—` | `app.py:379` |
| 🔓 open | `GET` | [`/api/builds/{build_path:path}/presigned`](../reference/routes/get__api_builds_build_path_path_presigned.md) | `—` | `app.py:439` |
| 🔓 open | `POST` | [`/api/deploy`](../reference/routes/post__api_deploy.md) | `—` | `app.py:393` |
| 🔓 open | `POST` | [`/api/deploy/rollback`](../reference/routes/post__api_deploy_rollback.md) | `—` | `app.py:480` |
| 🔓 open | `GET` | [`/api/deploy/{deployment_id}/status`](../reference/routes/get__api_deploy_deployment_id_status.md) | `—` | `app.py:457` |
| 🔓 open | `GET` | [`/api/health`](../reference/routes/get__api_health.md) | `—` | `app.py:219` |
| 🔓 open | `POST` | [`/api/query`](../reference/routes/post__api_query.md) | `—` | `app.py:241` |
