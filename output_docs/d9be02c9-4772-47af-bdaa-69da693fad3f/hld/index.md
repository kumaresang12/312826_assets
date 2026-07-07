# code-analyser-repo-wi3tidcg — High-Level Design

This system automates the path from idea to deployed application by orchestrating a team of specialized AI agents through natural language. A product manager can describe a feature, a developer can ask an architecture question, or a stakeholder can request a full application build—the platform routes each query to the appropriate persona agent (architect, business analyst, developer, tester, scrum master, UI/UX expert) powered by AWS Bedrock and coordinates their responses through LangGraph conversation flows.

Under the hood, the codebase is a single FastAPI monolith organized into a clear hierarchy. The root exposes the REST API; user requests flow into `agent.py` for conversational orchestration, then fan out to the `services` layer when concrete work is needed. `BuilderService` generates and packages code into ZIP archives, Docker images, or Lambda bundles. `DeployerService` provisions the necessary AWS resources—S3 buckets for static sites, ECS Fargate containers, or Lambda functions—and tracks deployment status. `GitLabPusher` synchronizes build artifacts to a remote repository. All three depend heavily on `services/cloud`, the most-used internal module, which hides AWS SDK details behind storage and deployment provider interfaces.

At runtime, the platform deploys as a collection of Kubernetes microservices—one per agent persona—defined in the `k8s` overlay and wired together via nginx ingress routing. CI/CD pipelines in `.github/workflows` build Docker images, push them to Amazon ECR, and roll updates to EKS. The `api-collection` and `bruno` directories hold API tests and examples; `templates` and `ui` provide web consoles for interactive queries.

The pages below drill into component responsibilities, data contracts, and deployment topology. Start with the module and capability views to see how responsibilities are divided, then explore the routes and Kubernetes configuration for runtime behavior.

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
