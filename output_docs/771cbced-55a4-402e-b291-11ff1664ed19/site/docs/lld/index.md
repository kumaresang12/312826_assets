# code-analyser-repo-3yz12q_l — Low-Level Design

This system comprises **2 modules** arranged in a flat, single-layer architecture: one application module containing the FastAPI server, LangGraph ReAct agent, and authenticated knowledge-base tool, plus a DevOps configuration module for CI/CD. The **edge count is zero** because the application layer is self-contained—there are no internal collaborations, only external dependencies managed through `pyproject.toml`. This reflects the system's nature as a standalone containerized service rather than a decomposed multi-component application.

The architecture exhibits no degraded modules and no cyclic dependencies, a consequence of the trivial graph topology. The single application module acts as both **composition root** and operational surface, wiring together `agent.py`, `em_tool.py`, the FastAPI routes, and the Mangum AWS Lambda handler in one place. There are no intermediate layers, no shared utilities factored out, and no internal fan-in or fan-out to track. The `.github` workflow module remains an isolated artifact that orchestrates the ECR push and EKS deployment but contributes no code dependencies.

For the higher-level narrative—how the LangGraph agent, Keycloak OBO token exchange, and A2A HTTP contract fit together—consult the **HLD Components** page, which describes the service's external interfaces and deployment model in architectural terms.

## Modular structure at a glance

| Dimension | Value |
|---|---|
| Modules | 2 |
| Degraded summaries | 0 |
| Dependency edges | 0 |
| Acyclic | yes |
| Topological layers | 1 |
| Cycles | 0 |
| Per-module pages emitted | 2 |

## All modules

| Module | Responsibility |
|---|---|
| [.](modules/root.md) | This module is the root of a Knowledgebase Retriever Agent service — a containerized AI agent that exposes… |
| [.github](modules/github.md) | Contains GitHub repository configuration including code ownership rules (CODEOWNERS) for review/approval ro… |


---

**Related surfaces.** [HLD Components](../hld/components.md) · [HLD Architecture](../hld/architecture.md) · [Codebase Guide](../modules/index.md)
