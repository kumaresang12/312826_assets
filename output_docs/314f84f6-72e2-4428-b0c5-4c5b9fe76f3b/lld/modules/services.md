# Module — `services` (LLD)

The `services` directory serves as the application's primary orchestration layer, exposing three high-level workflow coordinators: `BuilderService`, `DeployerService`, and `GitLabPusher`. This module sits at fan-in zero, meaning no other module depends on it—a typical composition-root pattern where top-level controllers assemble lower-level capabilities without being consumed elsewhere in the system. It depends solely on `services/cloud` (fan-out 1), delegating all provider-specific storage, packaging, and container operations to that neighbour while maintaining provider agnosticism in its own logic.

The public surface is cleanly scoped: `BuilderService` drives the pipeline from requirements to packaged Lambda artifacts, `DeployerService` manages deployment lifecycle including status polling and rollback, and `GitLabPusher` handles version-control publication. Each service composes cloud abstractions rather than invoking infrastructure directly, keeping side-effect surfaces well-contained. The zero fan-in suggests these classes are instantiated near the application entry point and not imported by peer modules, which aligns with their role as workflow roots rather than shared utilities.

For the complete file inventory and per-file responsibilities within this module, consult the **Codebase Guide** entry for `services`, which enumerates `builder.py`, `deployer.py`, `gitlab_pusher.py`, and the package initializer.

_Domain hint: `AI-driven application code generation and multi-cloud deployment automation`_

## Responsibility

The `services` module provides high-level orchestration services that coordinate the application's code generation, deployment, and version-control workflows. `BuilderService` runs the end-to-end pipeline of turning natural language requirements into generated code, packaging Lambda artifacts, and storing outputs; `DeployerService` handles cloud deployment lifecycle (download artifacts, deploy to container services, status checks, rollbacks); and `GitLabPusher` publishes build artifacts to GitLab repositories. It composes cloud-provider abstractions from the `services/cloud` module to remain provider-agnostic across storage, packaging, and container deployment operations.

## At a glance

| Dimension | Value |
|---|---|
| Files | 4 |
| Public surface | 3 symbol(s) |
| Collaborators | 1 |
| Fan-in | 0 module(s) |
| Fan-out | 1 module(s) |

## Public surface

- `BuilderService`
- `DeployerService`
- `GitLabPusher`

## Depends on

_Modules this one imports from. These are the surfaces this module relies on._

- [`services/cloud`](./services__cloud.md)

## Files in this module

| File | Purpose | Exports |
|---|---|---|
| `services/__init__.py` | This is an empty package initializer file that marks the 'services' directory as a Python package… | — |
| `services/builder.py` | Orchestrates end-to-end application code generation from natural language requirements, including… | `BuilderService`, `_validate_build_request`, `_sanitize_requirements` |
| `services/deployer.py` | This file implements the DeployerService, which orchestrates the deployment pipeline by downloadi… | `DeployerService` |
| `services/gitlab_pusher.py` | This file provides a service class that pushes build artifacts to GitLab by creating or finding p… | `GitLabPusher` |


---

**Related surfaces.** [Codebase Guide entry](../../guide/modules/services.md) · [LLD overview](../index.md) · [HLD Components](../../hld/components.md)
