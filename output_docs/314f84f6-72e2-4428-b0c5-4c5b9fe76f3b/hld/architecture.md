# code-analyser-repo-cgdxua87 — Architecture

The system adopts a **modular monolith** architecture with a deliberate abstraction seam at `services/cloud`, which isolates provider-specific concerns and is depended upon by the higher-level `services` module. This design choice enables pluggable cloud backends while maintaining a single deployable artifact per agent; the substrate's 2-layer acyclic stratification confirms clean unidirectional flow from application logic down to infrastructure adapters. FastAPI serves as the web framework, suggesting synchronous HTTP endpoints compose the external interface, and the absence of cycles across 14 modules indicates disciplined import hygiene at the coarse-grained boundary level.

Deployment follows a **per-agent microservices** model despite the monolithic codebase structure—each agent instance runs as an isolated service, likely differentiated by configuration rather than code splitting. The single aggregated import edge and low edge count (1) reflect either aggressive module consolidation in the visualization or a genuinely sparse top-level dependency graph, both of which simplify onboarding but may mask finer-grained coupling within module interiors. The `services/cloud` module's position as the sole top dependency target marks it as the composition root for all cloud interactions, a pattern that centralizes side-effect surfaces but risks becoming a bottleneck if provider-specific logic leaks upward.

Concrete module structure, import paths, and the boundary between `services` and `services/cloud` are detailed in the **Codebase Guide**; deployment topology and agent instantiation mechanics live in **Operations**.

**Architecture style.** modular monolith with a pluggable cloud-provider abstraction, deployed as per-agent microservices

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
