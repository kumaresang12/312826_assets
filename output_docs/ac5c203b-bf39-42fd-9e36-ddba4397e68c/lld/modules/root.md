# Module — `.` (LLD)

The root module `.` serves as the composition root for the entire multi-agent AI orchestration platform, exposing a FastAPI application surface that includes `app`, `lifespan`, and twelve endpoint-facing data models (`Agent`, `AgentState`, `QueryResponse`, `DeployRequest`, etc.). It wires together AWS Bedrock-powered conversational agents via LangGraph state machines, a code-generation pipeline (`process_query`, `create_build`), and a deployment orchestrator (`deploy_build`) that targets Lambda and ECS. With a fan-in of zero and fan-out of zero—despite declaring seven collaborators—this module sits outside the internal dependency graph, consuming first-party `services.builder`, `services.deployer`, `services.cloud.aws`, and `services.gitlab_pusher` alongside third-party frameworks (`langchain_aws`, `langgraph`, `fastapi`) but exporting no Python package that other modules import.

The public surface of eighteen symbols defines the HTTP contract and agent domain primitives while delegating all build, deploy, and cloud interaction logic to the `services` hierarchy. Configuration flows through a centralized `Config` object populated from environment variables, and the FastAPI `lifespan` context manager handles agent initialization before accepting requests on port 8000. The module bundles deployment scaffolding (Dockerfile, IAM policy JSON, docker-compose.yml) directly at the root, signaling that the entire application treats this directory as both the entrypoint and the container image context. Because fan-in remains zero, no internal module re-exports these symbols; every downstream consumer of `process_query` or `deploy_build` must import directly from the root, creating a single-hop coupling pattern.

For a file-level inventory—including `agent.py`, `config.py`, and the bundled deployment artifacts—consult the Codebase Guide entry for module `.`, which enumerates the zero tracked Python files and associated resources that comprise this composition root.

_Domain hint: `Multi-agent AI orchestration platform for code generation and AWS cloud deployment automation`_

## Responsibility

This is the root module of a multi-agent AI system that exposes a FastAPI-based REST API for interacting with AWS Bedrock-powered conversational agents. It orchestrates query processing across different AI personas (via `agent.py` using LangGraph state machines), builds application code from requirements, and deploys generated builds to AWS infrastructure (Lambda/ECS) with optional GitLab integration. The module bundles deployment artifacts (Dockerfile, docker-compose.yml, IAM-policy.json, requirements.txt) for containerized execution on port 8000, and centralizes environment-driven configuration via `config.py`. It depends on a `services` package (builder, deployer, cloud.aws, gitlab_pusher) for build/deploy workflows and supports multi-format file ingestion (xlsx, docx, pdf, csv, html, markdown).

## At a glance

| Dimension | Value |
|---|---|
| Files | 0 |
| Public surface | 18 symbol(s) |
| Collaborators | 7 |
| Fan-in | 0 module(s) |
| Fan-out | 0 module(s) |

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


---

**Related surfaces.** [Codebase Guide entry](../../guide/modules/root.md) · [LLD overview](../index.md) · [HLD Components](../../hld/components.md)
