# code-analyser-repo-cgdxua87 — Low-Level Design

This system decomposes into 14 modules arranged across 2 layers, achieving strict acyclicity with a single inter-module dependency edge. The architecture is a modular monolith deployed as per-agent microservices: the root composition point lives in `app.py` and `agent.py`, which expose a FastAPI service that orchestrates persona-based LangGraph agents (architect, business_analyst, developer, tester, ux_expert, deployment_agent) declared as Markdown prompt specifications under `skills/agents`. The orchestration delegates end-to-end code-generation, packaging, and deployment workflows to the `services` layer—`BuilderService`, `DeployerService`, and `GitLabPusher`—which in turn depends on the sole fan-in hub at `services/cloud`, the cloud-provider abstraction exporting `CloudStorageProvider` and `CloudDeploymentProvider` interfaces backed by AWS S3, ECS Fargate, and Lambda implementations.

The remaining eleven modules are leaf nodes: `templates` and `ui` hold HTML rendering assets, `k8s` contains per-agent Kubernetes manifests, `.github/workflows` defines CI/CD pipelines, `api-collection` and `bruno` supply Bruno API test collections, and six `output_docs/*` directories archive documentation-generation run outputs. Zero cyclic SCCs and zero degraded modules indicate the dependency graph remains navigable; the single edge (`services` → `services/cloud`) enforces layering by isolating cloud-specific side effects behind the abstraction boundary, preventing the composition root from coupling directly to AWS SDKs.

For the higher-level component view—business capabilities, agent personas, and the rationale behind the pluggable cloud abstraction—consult the **HLD Components** page.

## Modular structure at a glance

| Dimension | Value |
|---|---|
| Modules | 14 |
| Degraded summaries | 0 |
| Dependency edges | 1 |
| Acyclic | yes |
| Topological layers | 2 |
| Cycles | 0 |
| Per-module pages emitted | 14 |

## Top fan-in modules

_Modules with the most dependents — these are the natural stable APIs of the system. Editing them ripples furthest._

| Module | Fan-in |
|---|---|
| [`services/cloud`](modules/services__cloud.md) | 1 |

## Composition roots

_Modules with the most outgoing dependencies — they orchestrate the most collaborators and are the natural place to start a code walk._

| Module | Fan-out |
|---|---|
| [`services`](modules/services.md) | 1 |

## All modules

| Module | Responsibility |
|---|---|
| [.](modules/root.md) | Root module of a Multi-Agent AI System that exposes a FastAPI web service (`app.py`) orchestrating persona-… |
| [.github](modules/github.md) | Repository governance configuration directory containing GitHub-specific metadata. It houses the CODEOWNERS… |
| [.github/workflows](modules/github__workflows.md) | Defines the GitHub Actions CI/CD workflow for the repository, delegating to a reusable workflow (`Accenture… |
| [api-collection](modules/api__collection.md) | Bruno API collection defining HTTP request specifications for interacting with a backend service that gener… |
| [bruno](modules/bruno.md) | This module is a Bruno API client collection that provides a suite of manually-runnable HTTP request defini… |
| [bruno/environments](modules/bruno__environments.md) | Provides Bruno API client environment configuration for local development. Contains the `Local` environment… |
| [k8s](modules/k8s.md) | Provides Kubernetes deployment manifests for the ih-agents platform, defining the full cluster topology for… |
| [output_docs/8aa3672f-6cb5-47d4-b649-36f876ac7c4c](modules/output_docs__8aa3672f__6cb5__47d4__b649__36f876ac7c4c.md) | This module is an isolated output artifact directory containing the complete set of generated documentation… |
| [output_docs/ef2032b6-2b50-4b2d-86b8-ec6d1e49628f](modules/output_docs__ef2032b6__2b50__4b2d__86b8__ec6d1e49628f.md) | This module is an isolated output directory containing the complete set of generated documentation artifact… |
| [services](modules/services.md) | The `services` module provides high-level orchestration services that coordinate the application's code gen… |
| [services/cloud](modules/services__cloud.md) | Provides a cloud provider abstraction layer with concrete AWS implementations for storage and container/fun… |
| [skills/agents](modules/skills__agents.md) | This module is a catalog of agent persona specifications defined as Markdown prompt templates. Each file de… |
| [templates](modules/templates.md) | Provides the HTML template assets used to render the web application's user-facing pages, specifically the… |
| [ui](modules/ui.md) | Provides the standalone frontend view layer for a multi-agent test console, delivering an HTML page with a… |


---

**Related surfaces.** [HLD Components](../hld/components.md) · [HLD Architecture](../hld/architecture.md) · [Codebase Guide](../modules/index.md)
