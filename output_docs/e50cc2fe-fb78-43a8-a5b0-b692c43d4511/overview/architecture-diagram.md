# Enterprise knowledge-base retrieval and research automation via conversational AI agents Documentation — Architecture

**Architecture style.** containerized single-service AI agent (LangGraph ReAct agent exposed over A2A HTTP, deployed as an AWS Lambda/EKS container)

_The diagram-agent did not emit an architecture block this run. The module breakdown below carries the same information in textual form (each module's responsibility + collaborators)._

## Modules at a glance

| Module | Responsibility | Collaborators |
|---|---|---|
| [.](../guide/modules/root.md) | This module is the root of a Knowledgebase Retriever Agent service — a containerized AI agent that exposes an Agent-to-Agent (A2A) HTTP A… | — |
| [.github](../guide/modules/github.md) | Contains GitHub repository configuration including code ownership rules (CODEOWNERS) for review/approval routing and the CI/CD workflow d… | `Accenture-NEU/312826_ci-cd/.github/workflows/py-k8s-build-deploy.yml` |

The full per-module deep dives live under [Codebase Guide](../guide/index.md).
