# Enterprise knowledge-base retrieval and research automation via conversational AI agents Documentation — Glossary

Alphabetical reference for every domain entity and business capability the system mentions. Two badges:

- **Entity** — a noun in the data model (a SQL table, a Pydantic schema, a Go struct).
- **Capability** — a verb the system performs, typically tied to a bounded context.

Where a description is available, it's the LLM-derived business summary cited to the source declaration. Entities show their field count; capabilities show their bounded context.

| Term | Type | What it is |
|---|---|---|
| `.` | Capability | This module is the root of a Knowledgebase Retriever Agent service — a containerized AI agent that exposes an Agent-to-Agent (A2A) HTTP API for performing research queries against an enterprise knowledge base. It composes a FastAPI/Starlette server (`server.py`) that delegates to a LangGraph-based ReAct agent (`agent.py`) which uses an LLM via `langchain_litellm` and a single tool (`em_tool.py`) for authenticated knowledge-base search with optional Keycloak OBO token exchange. The module is packaged as an AWS Lambda container (`Dockerfile`, with a Mangum `handler`) and described by `manifest.json` and `instructions.md` which define the agent's identity and research-oriented behavior. The graph reports this as an isolated module with no internal fan-in/fan-out, indicating it is a standalone deployable service rather than a shared library. |
| `.github` | Capability | Contains GitHub repository configuration including code ownership rules (CODEOWNERS) for review/approval routing and the CI/CD workflow definition (asset-deployment.yml) that triggers a reusable pipeline to build, containerize, push to Amazon ECR, and deploy the Integration Hub application to Amazon EKS. |
