# Module — `.` (LLD)

The root module at `.` serves as the composition root for the entire multi-agent orchestration platform, exporting a FastAPI application (`app`) alongside twelve public symbols that define the system's HTTP contract and core orchestration primitives. Its `public_surface` includes top-level types (`Agent`, `AgentState`, `Config`, request/response DTOs) and four entry-point functions—`process_query`, `create_build`, `deploy_build`, `list_agents`—that delegate to downstream services in `services.builder`, `services.deployer`, `services.cloud.aws`, and `services.gitlab_pusher`. This module has zero fan-in and zero fan-out by architectural convention: it depends on eight collaborators (including `langgraph`, `langchain_aws`, `fastapi`, and AWS Bedrock) but no other module depends on it, reinforcing its role as the outermost layer where HTTP requests enter and side effects begin.

Because the substrate reports zero files in this directory, the implementation logic lives in neighbouring services while this root gathers configuration (`config.py` loading environment variables), the Dockerfile manifest, and the IAM policy document that grants AWS permissions. The absence of internal modules and the one-way dependency flow keep layering violations unlikely, though the broad collaborator count (eight external packages and four internal service modules) signals a wide side-effect surface. For the file-level breakdown—covering `app.py`, `agent.py`, `config.py`, `Dockerfile`, `docker-compose.yml`, and `IAM-policy.json`—consult the **Codebase Guide** entry for module `.`, which enumerates each artifact and its purpose within the containerized deployment envelope.

_Domain hint: `Multi-agent AI orchestration platform with cloud-based code generation and deployment automation`_

## Responsibility

Root module of a Multi-Agent AI System that exposes a FastAPI web service (`app.py`) orchestrating persona-driven LangGraph agents (`agent.py`) backed by AWS Bedrock Claude LLMs. It handles user query processing, file-context extraction (xlsx/docx/pdf/html/markdown), build generation from requirements, and deployment workflows to AWS Lambda/ECS with S3 storage and GitLab integration. Configuration is centralized in `config.py` loading from environment variables, and the whole system is packaged for containerized deployment via `Dockerfile` and `docker-compose.yml`, with an accompanying `IAM-policy.json` defining required AWS permissions.

## At a glance

| Dimension | Value |
|---|---|
| Files | 0 |
| Public surface | 13 symbol(s) |
| Collaborators | 8 |
| Fan-in | 0 module(s) |
| Fan-out | 0 module(s) |

## Public surface

- `app`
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
- `health`


---

**Related surfaces.** [Codebase Guide entry](../../guide/modules/root.md) · [LLD overview](../index.md) · [HLD Components](../../hld/components.md)
