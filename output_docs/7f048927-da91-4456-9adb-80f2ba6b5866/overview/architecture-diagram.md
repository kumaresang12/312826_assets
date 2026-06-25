# AI-driven software development lifecycle automation: multi-agent code generation, packaging, and AWS cloud deployment Documentation — Architecture

**Architecture style.** modular monolith with a microservices deployment topology — a single FastAPI codebase (root → `services` → `services/cloud`) packaged and deployed as per-agent Kubernetes microservices via the `k8s` overlay

Modules (2 of 13 shown) connected by 1 of 1 aggregated import edge(s). Most depended-on: `services/cloud` (1). Most depending: `services` (1). The graph stratifies into 2 topological layer(s). The dependency graph is acyclic.

```mermaid
graph LR
  services["services"]
  services_cloud["services/cloud"]
  services -->|2| services_cloud
```

## Modules at a glance

| Module | Responsibility | Collaborators |
|---|---|---|
| [.](../guide/modules/root.md) | This is the root module of a multi-agent AI system that exposes a FastAPI-based REST API for interacting with AWS Bedrock-powered convers… | `services.builder`, `services.deployer`, `services.cloud.aws`, `services.gitlab_pusher` |
| [.github](../guide/modules/github.md) | Holds GitHub-specific repository configuration, currently containing a CODEOWNERS file that defines review and approval ownership rules m… | — |
| [.github/workflows](../guide/modules/github__workflows.md) | Defines the GitHub Actions CI/CD workflow for the Integration Hub application, delegating to a reusable upstream workflow (`py-k8s-build-… | `Accenture-NEU/312826_ci-cd/.github/workflows/py-k8s-build-deploy.yml@dev`, `AWS ECR`, `AWS EKS` |
| [api-collection](../guide/modules/api__collection.md) | This module is a Bruno API collection that documents and provides executable HTTP request specifications for the platform's REST API. It… | — |
| [bruno](../guide/modules/bruno.md) | This module is a Bruno API client collection that provides HTTP request definitions for manually testing and documenting the project's AP… | — |
| [bruno/environments](../guide/modules/bruno__environments.md) | Provides Bruno environment configuration for local API testing/development. Contains the `Local.bru` file defining environment-specific v… | — |
| [k8s](../guide/modules/k8s.md) | Provides the Kubernetes deployment manifests for the `riai-agents` platform, packaging six agent microservices (architect, business-analy… | `Kubernetes API`, `nginx-ingress controller`, `uvicorn (agent runtime)` |
| [output_docs/8aa3672f-6cb5-47d4-b649-36f876ac7c4c](../guide/modules/output_docs__8aa3672f__6cb5__47d4__b649__36f876ac7c4c.md) | This module is an isolated documentation output directory containing the artifacts of a single documentation generation run (run ID `8aa3… | — |
| [output_docs/ef2032b6-2b50-4b2d-86b8-ec6d1e49628f](../guide/modules/output_docs__ef2032b6__2b50__4b2d__86b8__ec6d1e49628f.md) | This module is a generated output documentation bundle for a single analysis run (ID `ef2032b6-2b50-4b2d-86b8-ec6d1e49628f`), containing… | — |
| [services](../guide/modules/services.md) | Orchestrates the end-to-end lifecycle of LLM-generated web applications: `BuilderService` validates and sanitizes natural-language build… | `services/cloud`, `agent` |
| [services/cloud](../guide/modules/services__cloud.md) | Provides cloud provider abstractions and concrete implementations for storage and deployment operations. The `base` module defines abstra… | `services` |
| [skills/agents](../guide/modules/skills__agents.md) | Houses a collection of agent persona specification documents (Markdown prompt templates) that define distinct AI agent roles for a softwa… | — |
| [templates](../guide/modules/templates.md) | Holds the HTML view templates for the web application, currently containing `index.html` which defines the structure and layout of the ma… | — |
| [ui](../guide/modules/ui.md) | Provides the static HTML frontend for a Multi-Agent Test Console, rendering the UI through which users select agents, submit queries, and… | — |

The full per-module deep dives live under [Codebase Guide](../guide/index.md).
