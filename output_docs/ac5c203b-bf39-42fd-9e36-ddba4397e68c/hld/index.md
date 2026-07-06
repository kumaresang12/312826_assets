# code-analyser-repo-fz2kk5sj — High-Level Design

**Enterprise Development Automation Platform**

This system is a multi-agent AI platform that automates the software development lifecycle through natural-language conversation. When a product manager describes a feature or an engineer asks "build me a REST API for inventory tracking," the platform interprets the request, generates working code, packages it as a ZIP archive or Docker container, and deploys it to AWS—without requiring the user to write infrastructure-as-code or navigate cloud consoles. It orchestrates a team of specialist agents (architect, developer, tester, UI designer) backed by AWS Bedrock large language models, each defined by prompt templates in the `skills/agents` directory, and routes requests through a LangGraph conversation graph that hands off to build and deployment services when code generation is needed.

The architecture is a modular monolith deployed as Kubernetes microservices: a single FastAPI codebase (`services/cloud` at the core) is packaged into separate containers—one per agent persona—and exposed through nginx ingress routes like `/architect/query` or `/developer/query`. The `services` layer sits above the cloud abstractions: `BuilderService` turns specifications into application artifacts, `DeployerService` pushes them to S3 buckets, ECS Fargate clusters, or Lambda functions, and `GitLabPusher` synchronizes outputs to version control. Every AWS interaction flows through provider interfaces (`CloudStorageProvider`, `CloudDeploymentProvider`) so the system can swap storage or compute backends without rewriting orchestration logic. Users can also upload Excel sheets, Word documents, or PDFs to enrich agent context during conversations.

The repository includes deployment automation (GitHub Actions workflows for ECR and EKS), API test collections in the `bruno` and `api-collection` folders, and a simple HTML frontend in `templates` for browser-based queries. The pages that follow explain the agent orchestration model, the build-and-deploy pipeline, the cloud provider abstractions, and the Kubernetes deployment topology in detail.

## System at a glance

| Dimension | Value |
|---|---|
| Architecture style | modular monolith with a microservices deployment topology — a single FastAPI codebase (root → `services` → `services/cloud`) packaged and deployed as per-agent Kubernetes microservices via the `k8s` overlay |
| Primary domain | AI-driven software development lifecycle automation: multi-agent code generation, packaging, and AWS cloud deployment |
| Modules | 12 |
| Parsed files | 93 |
| HTTP routes | 11 |
| Domain entities | 8 |
| Background jobs | 0 |
| Deployment manifests | 0 |
| Bounded contexts | 12 |
| Business capabilities | 12 |

## Dive deeper

- [System context](system-context.md) — what's inside the boundary, what's outside, who talks to it.
- [Components](components.md) — major components, their responsibilities, and the fan-in / fan-out leaders.
- [Architecture](architecture.md) — architectural style, key patterns, layering, and the system diagram.
- [Data flows](data-flows.md) — how requests flow through the system end-to-end for the busiest routes.
- [Integration](integration.md) — external systems this service talks to (DBs, caches, queues, third-party APIs).
- [Deployment](deployment.md) — services, container images, background workers, scaling notes.


---

**Related surfaces.** [Overview](../overview/index.md) · [Codebase Guide](../guide/index.md) · [API Reference](../reference/index.md) · [Operations](../operations/index.md)
