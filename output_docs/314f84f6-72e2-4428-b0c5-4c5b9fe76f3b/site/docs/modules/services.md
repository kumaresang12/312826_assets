# Module — `services`

_Domain hint: `AI-driven application code generation and multi-cloud deployment automation`_

## Responsibility

The `services` module provides high-level orchestration services that coordinate the application's code generation, deployment, and version-control workflows. `BuilderService` runs the end-to-end pipeline of turning natural language requirements into generated code, packaging Lambda artifacts, and storing outputs; `DeployerService` handles cloud deployment lifecycle (download artifacts, deploy to container services, status checks, rollbacks); and `GitLabPusher` publishes build artifacts to GitLab repositories. It composes cloud-provider abstractions from the `services/cloud` module to remain provider-agnostic across storage, packaging, and container deployment operations.

## Public surface

- `BuilderService`
- `DeployerService`
- `GitLabPusher`

## Collaborators

- `services/cloud`

## Files in this module

| File | Purpose | Exports |
|---|---|---|
| `services/__init__.py` | This is an empty package initializer file that marks the 'services' directory as a Python package… | — |
| `services/builder.py` | Orchestrates end-to-end application code generation from natural language requirements, including… | `BuilderService`, `_validate_build_request`, `_sanitize_requirements` |
| `services/deployer.py` | This file implements the DeployerService, which orchestrates the deployment pipeline by downloadi… | `DeployerService` |
| `services/gitlab_pusher.py` | This file provides a service class that pushes build artifacts to GitLab by creating or finding p… | `GitLabPusher` |

---

See also: [Modules index](index.md) — every module in this run.
