# canvas-repo-d217wjgd — High-Level Design

**Cloud Build Platform** is a multi-agent AI system that generates, packages, and deploys web applications from natural-language descriptions. A product manager can ask for "a data dashboard with user authentication," and the platform will produce working Python code, bundle it as a Docker container or AWS Lambda zip, and stand it up on AWS infrastructure—all through a conversational REST API.

Under the hood, the codebase is organized as a modular monolith running on FastAPI. When a request arrives, the root module routes it to one of seven persona agents—architect, business analyst, developer, tester, scrum master, UI developer, or UX expert—each backed by AWS Bedrock and orchestrated through LangGraph state machines in `agent.py`. For build requests, control flows into the `services` layer: `BuilderService` generates source artifacts and packages them, `DeployerService` provisions AWS resources (S3 buckets, ECS Fargate clusters, or Lambda functions), and `GitLabPusher` synchronizes the outputs to version control. All three depend on `services/cloud`, which exposes `CloudStorageProvider` and `CloudDeploymentProvider` interfaces with concrete AWS implementations, making it the most heavily reused internal module.

Although the code lives in a single repository, deployment follows a microservices topology. The `k8s` overlay defines separate Kubernetes pods for each agent persona, fronted by an nginx ingress that routes `/architect`, `/developer`, and similar paths to the appropriate container. Continuous integration workflows in `.github/workflows` build images, push them to Amazon ECR, and roll them out to EKS. The `api-collection` and `bruno` folders hold REST client definitions for testing, while `templates` and `ui` serve the HTML frontend.

The pages below walk through data models and entities, agent definitions and prompt templates, the build-and-deploy service chain, cloud provider abstractions, the Kubernetes deployment strategy, and CI/CD automation in greater detail.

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
