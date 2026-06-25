# canvas-repo-zoweslb_ — High-Level Design

This system helps teams generate, package, and deploy applications by talking to a collection of AI agents that mirror real software-development roles. Instead of manually writing boilerplate or stitching together cloud resources, a user sends a natural-language request—"build me a data processing pipeline" or "deploy this as a Lambda function"—and the platform routes it to the right agent: an architect, a business analyst, a developer, a tester, a scrum master, or a UI/UX expert. Each agent is powered by AWS Bedrock and defined as a prompt template under `skills/agents`; when code needs to be generated, the platform hands off to a `BuilderService` that produces ZIP archives or Docker images, then a `DeployerService` that pushes them to AWS storage (S3), containers (ECS Fargate), or serverless functions (Lambda).

Behind the scenes, the orchestration layer lives in `services`, which fans out to `BuilderService`, `DeployerService`, and `GitLabPusher` for synchronizing outputs to a GitLab repository. All three lean on `services/cloud`, the most heavily reused module in the codebase: it wraps S3, ECS, and Lambda behind a pair of provider interfaces so the deployment logic does not couple directly to AWS. The entire codebase is a single FastAPI application that can be sliced at deployment time—the `k8s` overlay packages each agent as its own Kubernetes microservice, routed through an nginx ingress by path, so a cluster can scale the developer agent independently of the tester agent.

The platform also ingests Excel spreadsheets, Word documents, PDFs, CSVs, HTML pages, and Markdown files to enrich agent context, and it tracks deployment status so teams can roll back when needed. GitHub Actions workflows in `.github` automate image builds and pushes to Amazon ECR, while Bruno collections under `api-collection` and `bruno` let developers test endpoints without a UI.

The pages below walk through the agent persona catalog, the service orchestration contracts, the cloud provider abstractions, the Kubernetes topology, and the CI/CD automation in detail.

## System at a glance

| Dimension | Value |
|---|---|
| Architecture style | modular monolith with a microservices deployment topology — a single FastAPI codebase (root → `services` → `services/cloud`) packaged and deployed as per-agent Kubernetes microservices via the `k8s` overlay |
| Primary domain | AI-driven software development lifecycle automation: multi-agent code generation, packaging, and AWS cloud deployment |
| Modules | 14 |
| Parsed files | 93 |
| HTTP routes | 11 |
| Domain entities | 8 |
| Background jobs | 0 |
| Deployment manifests | 0 |
| Bounded contexts | 14 |
| Business capabilities | 14 |

## Dive deeper

- [System context](system-context.md) — what's inside the boundary, what's outside, who talks to it.
- [Components](components.md) — major components, their responsibilities, and the fan-in / fan-out leaders.
- [Architecture](architecture.md) — architectural style, key patterns, layering, and the system diagram.
- [Data flows](data-flows.md) — how requests flow through the system end-to-end for the busiest routes.
- [Integration](integration.md) — external systems this service talks to (DBs, caches, queues, third-party APIs).
- [Deployment](deployment.md) — services, container images, background workers, scaling notes.


---

**Related surfaces.** [Overview](../overview/index.md) · [Codebase Guide](../guide/index.md) · [API Reference](../reference/index.md) · [Operations](../operations/index.md)
