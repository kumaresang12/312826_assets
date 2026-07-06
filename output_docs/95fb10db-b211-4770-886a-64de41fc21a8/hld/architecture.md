# code-analyser-repo-rx_sx2re — Architecture

The system adopts a **modular monolith** architecture organized as a single FastAPI codebase that stratifies cleanly into two topological layers, with `services` at the root and `services/cloud` as the sole leaf module receiving a single aggregated import edge. Despite the monolithic source structure, the deployment topology follows a **microservices pattern**: the `k8s` overlay packages and deploys per-agent Kubernetes services, achieving operational isolation without fragmenting the codebase into separate repositories. This deliberate split—unified development surface, distributed runtime—trades off monolith simplicity (single test suite, atomic refactoring) against microservices autonomy (per-agent scaling, independent failure domains). The acyclic dependency graph and low edge count (1 import across 12 modules) indicate strong layer discipline and minimal coupling, though the shallow two-layer stratification suggests most business logic resides in `services/cloud` or adjacent leaf modules rather than intermediate abstraction layers.

No cycles were detected, affirming that the layering constraints hold at build time. The `services/cloud` module serves as the primary **dependency target**, implying it houses shared infrastructure clients, cloud SDK facades, or cross-agent utilities that upstream service modules compose. The architecture permits **horizontal scaling** at the agent boundary while preserving **vertical cohesion** within the codebase—a hybrid posture that demands disciplined module boundaries to prevent a future collapse into a distributed monolith. Concrete module definitions, import edges, and cycle-detection mechanics are enumerated in **Reference > Codebase Guide > Module Structure**.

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
