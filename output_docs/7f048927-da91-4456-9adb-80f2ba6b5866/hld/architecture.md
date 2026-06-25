# canvas-repo-zoweslb_ — Architecture

The codebase adopts a **modular monolith** architectural style—a single FastAPI application stratified into 14 modules across 2 topological layers—yet deploys with a **microservices topology** via per-agent Kubernetes overlays defined in the `k8s` directory. This hybrid approach preserves shared-code benefits (type safety, refactoring velocity, zero inter-service protocol overhead during development) while allowing independent scaling and fault isolation at runtime. The dependency graph is acyclic and exhibits minimal coupling: just 1 aggregated import edge connects the 2 externally visible modules, with `services/cloud` serving as the most depended-upon target and the `services` module acting as the sole top-level consumer. The low edge count and clean stratification signal disciplined layering; no cycles or fan-in hotspots exist to complicate testing or deployment boundaries.

The design trades the operational simplicity of a true monolith for the flexibility to **split compute workloads by agent type** without rewriting call sites or introducing a service mesh. Because the same Python package is reused across microservice images, changes to shared domain logic propagate atomically—there is no version skew between services—but deployments must coordinate to avoid mid-rollout protocol mismatches. The `services/cloud` module's singular inbound dependency suggests it encapsulates cloud-provider integration or infrastructure concerns, functioning as a **leaf layer** with no downstream callers inside the monolith.

Concrete module names, import relationships, and packaging overlays are detailed in the **Reference > Codebase Guide**; deployment manifests and agent-specific configurations live under **Operations > Kubernetes**.

**Architecture style.** modular monolith with a microservices deployment topology — a single FastAPI codebase (root → `services` → `services/cloud`) packaged and deployed as per-agent Kubernetes microservices via the `k8s` overlay

## System diagram

Modules (2 of 13 shown) connected by 1 of 1 aggregated import edge(s). Most depended-on: `services/cloud` (1). Most depending: `services` (1). The graph stratifies into 2 topological layer(s). The dependency graph is acyclic.

```mermaid
graph LR
  services["services"]
  services_cloud["services/cloud"]
  services -->|2| services_cloud
```

## Layers

_Topological layers, leaves first. Modules in layer 0 depend on nothing internal; deeper layers depend on shallower ones. Cyclic SCCs collapse to a single layer._

- **Layer 0** (12 module(s)): `.github`, `.github/workflows`, `api-collection`, `bruno`, `bruno/environments`, `k8s`, `output_docs/8aa3672f-6cb5-47d4-b649-36f876ac7c4c`, `output_docs/ef2032b6-2b50-4b2d-86b8-ec6d1e49628f` _(and 4 more)_
- **Layer 1** (1 module(s)): `services`


---

**Related surfaces.** [Components](components.md) · [Overview / architecture-diagram](../overview/architecture-diagram.md)
