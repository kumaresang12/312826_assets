# code-analyser-repo-cgdxua87 — High-Level Design

**Multi-Agent AI Orchestration for Software Delivery**

This system turns natural-language product requirements into deployed cloud applications by orchestrating multiple AI agents, each playing a specialized role in the software development lifecycle. A product manager can describe a feature in plain English, and the platform—anchored by a FastAPI service in `app.py` and `agent.py`—routes the request through persona-based agents (architect, developer, tester, UX expert, scrum master) powered by AWS Bedrock and Claude large language models. Each agent is defined by a declarative Markdown prompt in the `skills/agents` directory, and together they collaborate through LangGraph workflows to analyze requirements, generate code, package artifacts, and deploy to the cloud.

Under the hood, three key services manage the build-and-deploy pipeline. The BuilderService generates application code from requirements and packages it into Lambda-ready artifacts stored in S3 buckets. The DeployerService handles the full deployment lifecycle—provisioning resources, checking status, and rolling back if needed—targeting both AWS Lambda for serverless functions and ECS Fargate for containerized workloads. The GitLabPusher publishes generated builds to GitLab repositories, creating an auditable record of what was produced. All three services rely on a shared cloud-provider abstraction in `services/cloud`, which exposes interfaces like `CloudStorageProvider` and `CloudDeploymentProvider` backed by concrete AWS implementations, making it straightforward to add Azure or Google Cloud later.

The codebase also includes Kubernetes manifests in `k8s` for deploying each agent as an independent microservice, GitHub Actions workflows for continuous integration, and Bruno collections in `api-collection` and `bruno` for testing the HTTP routes. The platform supports file-context ingestion from Excel, Word, PDF, and Markdown documents, enriching queries with real-world constraints and data. The pages that follow break down the agent definitions, the services layer, the cloud abstraction, and the deployment topology in detail.

## System at a glance

| Dimension | Value |
|---|---|
| Architecture style | modular monolith with a pluggable cloud-provider abstraction, deployed as per-agent microservices |
| Primary domain | AI-driven software delivery automation — natural-language requirements to generated, built, and cloud-deployed applications |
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
