# AI-driven software delivery automation — natural-language requirements to generated, built, and cloud-deployed applications Documentation — Architecture

**Architecture style.** modular monolith with a pluggable cloud-provider abstraction, deployed as per-agent microservices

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
| [.](../guide/modules/root.md) | Root module of a Multi-Agent AI System that exposes a FastAPI web service (`app.py`) orchestrating persona-driven LangGraph agents (`agen… | `services.builder`, `services.deployer`, `services.cloud.aws`, `services.gitlab_pusher` |
| [.github](../guide/modules/github.md) | Repository governance configuration directory containing GitHub-specific metadata. It houses the CODEOWNERS file which declares automatic… | — |
| [.github/workflows](../guide/modules/github__workflows.md) | Defines the GitHub Actions CI/CD workflow for the repository, delegating to a reusable workflow (`Accenture-NEU/312826_ci-cd/.github/work… | `Accenture-NEU/312826_ci-cd/.github/workflows/py-k8s-build-deploy.yml`, `AWS ECR`, `AWS EKS` |
| [api-collection](../guide/modules/api__collection.md) | Bruno API collection defining HTTP request specifications for interacting with a backend service that generates, builds, deploys, and que… | — |
| [bruno](../guide/modules/bruno.md) | This module is a Bruno API client collection that provides a suite of manually-runnable HTTP request definitions for testing and exercisi… | — |
| [bruno/environments](../guide/modules/bruno__environments.md) | Provides Bruno API client environment configuration for local development. Contains the `Local` environment definition used by the Bruno… | — |
| [k8s](../guide/modules/k8s.md) | Provides Kubernetes deployment manifests for the ih-agents platform, defining the full cluster topology for six/nine agent microservices… | `reinvention-ai/ih-agents container image`, `Kubernetes API (ConfigMap, Secret, Deployment, Service, Ingress)`, `nginx ingress controller`, `Kustomize` |
| [output_docs/8aa3672f-6cb5-47d4-b649-36f876ac7c4c](../guide/modules/output_docs__8aa3672f__6cb5__47d4__b649__36f876ac7c4c.md) | This module is an isolated output artifact directory containing the complete set of generated documentation deliverables for a single doc… | — |
| [output_docs/ef2032b6-2b50-4b2d-86b8-ec6d1e49628f](../guide/modules/output_docs__ef2032b6__2b50__4b2d__86b8__ec6d1e49628f.md) | This module is an isolated output directory containing the complete set of generated documentation artifacts for a single repository anal… | — |
| [services](../guide/modules/services.md) | The `services` module provides high-level orchestration services that coordinate the application's code generation, deployment, and versi… | `services/cloud` |
| [services/cloud](../guide/modules/services__cloud.md) | Provides a cloud provider abstraction layer with concrete AWS implementations for storage and container/function deployment. `base.py` de… | `services` |
| [skills/agents](../guide/modules/skills__agents.md) | This module is a catalog of agent persona specifications defined as Markdown prompt templates. Each file describes a distinct role — Arch… | — |
| [templates](../guide/modules/templates.md) | Provides the HTML template assets used to render the web application's user-facing pages, specifically the main `index.html` file that se… | — |
| [ui](../guide/modules/ui.md) | Provides the standalone frontend view layer for a multi-agent test console, delivering an HTML page with a sidebar for agent selection, a… | — |

The full per-module deep dives live under [Codebase Guide](../guide/index.md).
