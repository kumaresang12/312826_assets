# canvas-repo-zoweslb_ — Components

The system decomposes into 14 modules arranged across 2 architectural layers with no cyclic dependencies—a clean layering discipline that simplifies onboarding and build-time reasoning. The `services/cloud` module stands as the sole fan-in leader (1 incoming edge), suggesting it exposes abstractions for storage and deployment that higher layers consume, while the `services` directory holds the primary fan-out position (1 outgoing dependency), indicating it orchestrates or delegates to cloud infrastructure concerns. This distribution implies a deliberately constrained surface: one module publishes the contract, one delegates to it, and the remaining 12 modules sit elsewhere in the layer hierarchy without competing composition roots or tangled adapter layers.

The single inter-module edge and absence of cycles reveal a tight, possibly nascent or deliberately minimalist architecture—either the system has been refactored to collapse intermediate layers, or domain logic lives outside these service boundaries. The low edge count also suggests that most modules are leaf nodes or entirely decoupled, which will either accelerate parallel development or signal that cross-cutting concerns (logging, metrics, secrets) are handled through shared globals rather than explicit dependency injection.

Concrete module names, file counts, and dependency flows appear in the **Reference > Codebase Guide** section; operational deployment targets and provider configuration live under **Operations > Infrastructure**.

## Most depended-on components

| Module | Fan-in | Responsibility |
|---|---|---|
| `services/cloud` | 1 | Provides cloud provider abstractions and concrete implementations for storage and deployment operations. Th… |

## Composition roots

_Modules with the highest out-degree — they orchestrate the most collaborators and are the natural place to start a code walk._

| Module | Fan-out |
|---|---|
| `services` | 1 |


---

**Related surfaces.** [Codebase Guide (per-module pages)](../modules/index.md) · [Architecture](architecture.md)
