# code-analyser-repo-cgdxua87 — Components

The system comprises 14 modules arranged in 2 layers with 1 dependency edge and no cycles—a deliberately flat architecture. The `services/cloud` directory exhibits the highest fan-in (1), acting as a cloud provider abstraction with concrete AWS implementations for storage and container orchestration, while the `services` directory shows the strongest fan-out (1). This distribution suggests a composition strategy that favors horizontal extension over deep hierarchical nesting, minimizing transitive coupling at the cost of potential duplication or looser interface contracts. The absence of cyclic dependencies indicates strict unidirectional flow, though the modest edge count implies that many modules operate in relative isolation or depend on external packages rather than internal siblings.

The single-layer fan-out from `services` to `services/cloud` frames the latter as the system's platform abstraction seam, localizing provider-specific side effects. With 14 modules and only one internal edge, most components are either terminal leaves or gateway modules connecting to external infrastructure—database clients, message queues, third-party APIs—surfaces that do not appear in this dependency graph but will dominate the operational profile. For the full module inventory and per-module dependency maps, see the **Reference / Codebase Guide**; for runtime wiring and environment configuration, consult **Operations / Configuration**.

## Most depended-on components

| Module | Fan-in | Responsibility |
|---|---|---|
| `services/cloud` | 1 | Provides a cloud provider abstraction layer with concrete AWS implementations for storage and container/fun… |

## Composition roots

_Modules with the highest out-degree — they orchestrate the most collaborators and are the natural place to start a code walk._

| Module | Fan-out |
|---|---|
| `services` | 1 |


---

**Related surfaces.** [Codebase Guide (per-module pages)](../modules/index.md) · [Architecture](architecture.md)
