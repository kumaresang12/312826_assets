# Module — `.`

_Domain hint: `Multi-agent AI orchestration platform for code generation and AWS cloud deployment automation`_

## Responsibility

This is the root module of a multi-agent AI system that exposes a FastAPI-based REST API for interacting with AWS Bedrock-powered conversational agents. It orchestrates query processing across different AI personas (via `agent.py` using LangGraph state machines), builds application code from requirements, and deploys generated builds to AWS infrastructure (Lambda/ECS) with optional GitLab integration. The module bundles deployment artifacts (Dockerfile, docker-compose.yml, IAM-policy.json, requirements.txt) for containerized execution on port 8000, and centralizes environment-driven configuration via `config.py`. It depends on a `services` package (builder, deployer, cloud.aws, gitlab_pusher) for build/deploy workflows and supports multi-format file ingestion (xlsx, docx, pdf, csv, html, markdown).

## Public surface

- `app`
- `lifespan`
- `Agent`
- `AgentState`
- `Config`
- `QueryResponse`
- `BuildResponse`
- `DeployRequest`
- `DeployResponse`
- `process_query`
- `create_build`
- `deploy_build`
- `list_agents`
- `list_builds`
- `deployment_status`
- `rollback_deployment`
- `get_build_presigned_url`
- `health`

## Collaborators

- `services.builder`
- `services.deployer`
- `services.cloud.aws`
- `services.gitlab_pusher`
- `langchain_aws`
- `langgraph`
- `fastapi`

---

See also: [Modules index](index.md) — every module in this run.
