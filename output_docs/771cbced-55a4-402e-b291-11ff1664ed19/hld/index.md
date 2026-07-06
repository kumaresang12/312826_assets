# code-analyser-repo-3yz12q_l — High-Level Design

**Knowledgebase Retriever Agent** is a containerized AI service that lets other software systems ask natural-language research questions and receive answers drawn from an enterprise knowledge base. When a calling application sends a query over HTTP, the agent reasons about how to satisfy it—breaking down the question, searching the knowledge base, and synthesizing a response—using a technique called ReAct that alternates between thinking and acting in a loop. The service handles its own authentication by exchanging the caller's credentials with Keycloak (a single sign-on system) so that every search respects the same permissions the user would have.

Under the hood, the agent is built with LangGraph, a framework for orchestrating large language models, and wraps a single tool (`em_tool.py`) that performs the actual knowledge-base lookups. The HTTP interface follows the Agent-to-Agent (A2A) protocol, which means it can slot into workflows alongside other agents without custom integration work. The entire service runs inside a Docker container and is deployed to Amazon Web Services—either as a Lambda function for on-demand scaling or as a pod in an Elastic Kubernetes Service (EKS) cluster for always-on availability. A GitHub Actions pipeline in `.github/asset-deployment.yml` automates the build, push to Amazon ECR (the container registry), and deployment steps.

Because this is a single-service repository, the architecture is deliberately simple: one application module at the root composes the FastAPI server, the agent logic, and the knowledge-base tool, with a second module holding the DevOps configuration. There are no internal microservices, no message queues, and no shared databases—just a self-contained research assistant that other systems can call.

The pages below walk through the capabilities in detail, the agent's reasoning flow, the deployment pipeline, and the HTTP contract for callers who want to integrate with the service.

## System at a glance

| Dimension | Value |
|---|---|
| Architecture style | containerized single-service AI agent (LangGraph ReAct agent exposed over A2A HTTP, deployed as an AWS Lambda/EKS container) |
| Primary domain | Enterprise knowledge-base retrieval and research automation via conversational AI agents |
| Modules | 2 |
| Parsed files | 11 |
| HTTP routes | 0 |
| Domain entities | 0 |
| Background jobs | 0 |
| Deployment manifests | 0 |
| Bounded contexts | 2 |
| Business capabilities | 2 |

## Dive deeper

- [System context](system-context.md) — what's inside the boundary, what's outside, who talks to it.
- [Components](components.md) — major components, their responsibilities, and the fan-in / fan-out leaders.
- [Architecture](architecture.md) — architectural style, key patterns, layering, and the system diagram.
- [Data flows](data-flows.md) — how requests flow through the system end-to-end for the busiest routes.
- [Integration](integration.md) — external systems this service talks to (DBs, caches, queues, third-party APIs).
- [Deployment](deployment.md) — services, container images, background workers, scaling notes.


---

**Related surfaces.** [Overview](../overview/index.md) · [Codebase Guide](../guide/index.md) · [API Reference](../reference/index.md) · [Operations](../operations/index.md)
