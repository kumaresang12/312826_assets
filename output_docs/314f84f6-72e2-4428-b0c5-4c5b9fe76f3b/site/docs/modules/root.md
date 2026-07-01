# Module — `.`

_Domain hint: `Multi-agent AI orchestration platform with cloud-based code generation and deployment automation`_

## Responsibility

Root module of a Multi-Agent AI System that exposes a FastAPI web service (`app.py`) orchestrating persona-driven LangGraph agents (`agent.py`) backed by AWS Bedrock Claude LLMs. It handles user query processing, file-context extraction (xlsx/docx/pdf/html/markdown), build generation from requirements, and deployment workflows to AWS Lambda/ECS with S3 storage and GitLab integration. Configuration is centralized in `config.py` loading from environment variables, and the whole system is packaged for containerized deployment via `Dockerfile` and `docker-compose.yml`, with an accompanying `IAM-policy.json` defining required AWS permissions.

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

## Collaborators

- `services.builder`
- `services.deployer`
- `services.cloud.aws`
- `services.gitlab_pusher`
- `langgraph`
- `langchain_aws`
- `fastapi`
- `AWS Bedrock`

---

See also: [Modules index](index.md) — every module in this run.
