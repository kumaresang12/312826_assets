# AI-driven software delivery automation — natural-language requirements to generated, built, and cloud-deployed applications Documentation — API Reference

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
