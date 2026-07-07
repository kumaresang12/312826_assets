# code-analyser-repo-wi3tidcg — Low-Level Design

This system comprises 12 modules arranged in 2 layers with no cyclic dependencies, reflecting a deliberate separation between orchestration (top layer) and infrastructure abstraction (bottom layer). The `services` module sits at the top of the fan-out tree, acting as the composition root that wires together `BuilderService`, `DeployerService`, and `GitLabPusher` to fulfill end-user build and deployment requests routed through LangGraph-based agents at the system boundary. All three of these orchestrators depend on `services/cloud`, which exhibits the highest fan-in (1 edge inbound) and encapsulates cloud provider concerns behind `CloudStorageProvider` and `CloudDeploymentProvider` interfaces—concrete AWS implementations (S3, ECS Fargate, Lambda) live here, making it the sole point of variance when substituting cloud vendors. The root FastAPI application and the per-persona agent definitions in `skills/agents` round out the runtime modules, while `k8s`, `.github`, `bruno`, `templates`, and `ui` supply deployment, CI/CD, testing, and frontend concerns that do not participate in the dependency graph.

No degraded modules appear in the substrate, and the acyclic structure ensures that every module can be understood in isolation once its immediate collaborators are known. The absence of strongly connected components means build order is deterministic and test boundaries remain clean. For a higher-altitude view of how these modules map to logical components (agent orchestration, build pipeline, cloud abstraction), consult the HLD Components page.

## Modular structure at a glance

| Dimension | Value |
|---|---|
| Modules | 12 |
| Degraded summaries | 0 |
| Dependency edges | 1 |
| Acyclic | yes |
| Topological layers | 2 |
| Cycles | 0 |
| Per-module pages emitted | 12 |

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
| [k8s](modules/k8s.md) | Provides the Kubernetes deployment manifests for the `riai-agents` platform, packaging six agent microservi… |
| [output_docs/8aa3672f-6cb5-47d4-b649-36f876ac7c4c](modules/output_docs__8aa3672f__6cb5__47d4__b649__36f876ac7c4c.md) | This module is an isolated documentation output directory containing the artifacts of a single documentatio… |
| [output_docs/ef2032b6-2b50-4b2d-86b8-ec6d1e49628f](modules/output_docs__ef2032b6__2b50__4b2d__86b8__ec6d1e49628f.md) | This module is a generated output documentation bundle for a single analysis run (ID `ef2032b6-2b50-4b2d-86… |
| [services](modules/services.md) | Orchestrates the end-to-end lifecycle of LLM-generated web applications: `BuilderService` validates and san… |
| [services/cloud](modules/services__cloud.md) | Provides cloud provider abstractions and concrete implementations for storage and deployment operations. Th… |
| [skills/agents](modules/skills__agents.md) | Houses a collection of agent persona specification documents (Markdown prompt templates) that define distin… |
| [src/execution_service/utils](modules/src__execution_service__utils.md) | Empty package initializer for the `utils` subpackage of the `execution_service`. Serves as a namespace mark… |
| [ui](modules/ui.md) | Provides the static HTML frontend for a Multi-Agent Test Console, rendering the UI through which users sele… |


---

**Related surfaces.** [HLD Components](../hld/components.md) · [HLD Architecture](../hld/architecture.md) · [Codebase Guide](../modules/index.md)
