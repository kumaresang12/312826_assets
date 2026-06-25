# canvas-repo-zoweslb_ — Low-Level Design

This system comprises 14 modules arranged in two acyclic layers, with `services` as the composition root (highest fan-out) orchestrating `BuilderService`, `DeployerService`, and `GitLabPusher` to handle code-generation and deployment workflows triggered by the FastAPI root module. All three services converge on `services/cloud` (highest fan-in), which exposes `CloudStorageProvider` and `CloudDeploymentProvider` interfaces backed by concrete AWS S3, ECS Fargate, and Lambda implementations—making it the most depended-upon leaf module in the runtime dependency graph. The absence of cycles and degraded modules indicates a disciplined layering discipline: agents and orchestrators sit above infrastructure abstractions, and no bidirectional coupling exists between any pair of modules.

Beyond the runtime codebase, the system deploys as per-agent Kubernetes microservices via manifests in `k8s` (nginx ingress fronting each LangGraph agent as an independent workload), CI/CD automation in `.github/workflows` targeting ECR and EKS, and test/frontend assets in `api-collection`, `bruno`, `templates`, and `ui`. The `output_docs` module captures generated artifact bundles from documentation runs but plays no role in runtime dependencies. For the higher-level view of how LangGraph agents, orchestration services, and cloud abstractions compose into the platform's capability model, see the HLD Components page.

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
| [.](modules/root.md) | This is the root module of a multi-agent AI system that exposes a FastAPI-based REST API for interacting wi… |
| [.github](modules/github.md) | Holds GitHub-specific repository configuration, currently containing a CODEOWNERS file that defines review… |
| [.github/workflows](modules/github__workflows.md) | Defines the GitHub Actions CI/CD workflow for the Integration Hub application, delegating to a reusable ups… |
| [api-collection](modules/api__collection.md) | This module is a Bruno API collection that documents and provides executable HTTP request specifications fo… |
| [bruno](modules/bruno.md) | This module is a Bruno API client collection that provides HTTP request definitions for manually testing an… |
| [bruno/environments](modules/bruno__environments.md) | Provides Bruno environment configuration for local API testing/development. Contains the `Local.bru` file d… |
| [k8s](modules/k8s.md) | Provides the Kubernetes deployment manifests for the `riai-agents` platform, packaging six agent microservi… |
| [output_docs/8aa3672f-6cb5-47d4-b649-36f876ac7c4c](modules/output_docs__8aa3672f__6cb5__47d4__b649__36f876ac7c4c.md) | This module is an isolated documentation output directory containing the artifacts of a single documentatio… |
| [output_docs/ef2032b6-2b50-4b2d-86b8-ec6d1e49628f](modules/output_docs__ef2032b6__2b50__4b2d__86b8__ec6d1e49628f.md) | This module is a generated output documentation bundle for a single analysis run (ID `ef2032b6-2b50-4b2d-86… |
| [services](modules/services.md) | Orchestrates the end-to-end lifecycle of LLM-generated web applications: `BuilderService` validates and san… |
| [services/cloud](modules/services__cloud.md) | Provides cloud provider abstractions and concrete implementations for storage and deployment operations. Th… |
| [skills/agents](modules/skills__agents.md) | Houses a collection of agent persona specification documents (Markdown prompt templates) that define distin… |
| [templates](modules/templates.md) | Holds the HTML view templates for the web application, currently containing `index.html` which defines the… |
| [ui](modules/ui.md) | Provides the static HTML frontend for a Multi-Agent Test Console, rendering the UI through which users sele… |


---

**Related surfaces.** [HLD Components](../hld/components.md) · [HLD Architecture](../hld/architecture.md) · [Codebase Guide](../modules/index.md)
