# Module — `services` (LLD)

The `services` module sits at the composition root of the application lifecycle orchestration, exposing `BuilderService` and `DeployerService` as the primary public surface for end-to-end web-application generation and deployment. With a fan-out of one (`services/cloud`) and fan-in of zero, this module has no internal dependents—every consumer imports it directly from the top level, making it the entry point for both build and deploy workflows. `BuilderService` validates natural-language requests via `_validate_build_request` and `_sanitize_requirements`, invokes the `agent` collaborator to synthesize application code, then packages artifacts (ZIP or Lambda) and persists them through `services/cloud` storage abstractions; `GitLabPusher` optionally syncs those outputs to GitLab. `DeployerService` retrieves the stored artifacts, launches containers, monitors health, and handles rollback.

Because `services` depends on `services/cloud` for S3-backed upload/download primitives and on `agent` for code generation, it carries the coupling to both infrastructure and AI layer, yet it remains focused on orchestration rather than implementing storage or inference itself. The zero fan-in signals that no other module builds on these services—client code (CLI, API handlers) imports `BuilderService` and `DeployerService` directly, which is typical for a composition root but can lead to tight coupling at call sites if the surface grows without facade abstraction.

For a file-level breakdown of `builder.py`, `deployer.py`, `gitlab_pusher.py`, and the package initializer, consult the **Codebase Guide** entry for `services`.

_Domain hint: `AI-driven application generation, packaging, and deployment automation`_

## Responsibility

Orchestrates the end-to-end lifecycle of LLM-generated web applications: `BuilderService` validates and sanitizes natural-language build requests, invokes an agent to generate code, packages artifacts (ZIP/Lambda), and persists them via cloud storage and optionally GitLab; `DeployerService` retrieves those artifacts and handles container deployment, status checks, and rollback; `GitLabPusher` syncs build outputs to GitLab repositories. The module composes storage abstractions from `services/cloud` (e.g., S3-backed clients) to provide upload/download primitives needed by both build and deploy flows.

## At a glance

| Dimension | Value |
|---|---|
| Files | 4 |
| Public surface | 5 symbol(s) |
| Collaborators | 2 |
| Fan-in | 0 module(s) |
| Fan-out | 1 module(s) |

## Public surface

- `BuilderService`
- `DeployerService`
- `GitLabPusher`
- `_validate_build_request`
- `_sanitize_requirements`

## Depends on

_Modules this one imports from. These are the surfaces this module relies on._

- [`services/cloud`](./services__cloud.md)

## Files in this module

| File | Purpose | Exports |
|---|---|---|
| `services/__init__.py` | This is an empty Python package initializer for the services module. It allows the services direc… | — |
| `services/builder.py` | This file orchestrates the end-to-end process of generating web applications from natural languag… | `BuilderService`, `_validate_build_request`, `_sanitize_requirements` |
| `services/deployer.py` | This file implements a DeployerService that orchestrates the complete deployment workflow: downlo… | `DeployerService` |
| `services/gitlab_pusher.py` | Provides a service for pushing build artifacts to GitLab repositories via REST API. Handles proje… | `GitLabPusher` |


---

**Related surfaces.** [Codebase Guide entry](../../guide/modules/services.md) · [LLD overview](../index.md) · [HLD Components](../../hld/components.md)
