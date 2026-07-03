# Enterprise knowledge-base retrieval and research automation via conversational AI agents Documentation — Bounded contexts

A bounded context is a self-consistent area of the domain — its own language, its own rules, its own model boundaries. Modules within a context speak the same dialect; modules across contexts may use the same word for different concepts (e.g. `Customer` in Billing vs Support). Sourced from the business-semantics agent's domain rollup; descriptions are LLM-derived against the modules it groups.

## `devops / ci-cd infrastructure configuration`

Modules participating in the 'devops / ci-cd infrastructure configuration' domain.

**Modules in this context:**

- `.github`

**Capabilities (1):**

- **.github** — Contains GitHub repository configuration including code ownership rules (CODEOWNERS) for review/approval routing and the CI/CD workflow definition (asset-deployment.yml) that triggers a reusable pipeline to build, containerize, push to Amazon ECR, and deploy the Integration Hub application to Amazon EKS.

## `enterprise knowledge-base retrieval / research ai agent (a2a protocol, aws lambda deployment)`

Modules participating in the 'enterprise knowledge-base retrieval / research ai agent (a2a protocol, aws lambda deployment)' domain.

**Modules in this context:**

- `.`

**Capabilities (1):**

- **.** — This module is the root of a Knowledgebase Retriever Agent service — a containerized AI agent that exposes an Agent-to-Agent (A2A) HTTP API for performing research queries against an enterprise knowledge base. It composes a FastAPI/Starlette server (`server.py`) that delegates to a LangGraph-based ReAct agent (`agent.py`) which uses an LLM via `langchain_litellm` and a single tool (`em_tool.py`) for authenticated knowledge-base search with optional Keycloak OBO token exchange. The module is packaged as an AWS Lambda container (`Dockerfile`, with a Mangum `handler`) and described by `manifest.json` and `instructions.md` which define the agent's identity and research-oriented behavior. The graph reports this as an isolated module with no internal fan-in/fan-out, indicating it is a standalone deployable service rather than a shared library.
