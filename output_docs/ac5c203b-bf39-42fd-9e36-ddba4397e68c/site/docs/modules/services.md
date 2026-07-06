# Module — `services`

_Domain hint: `AI-driven application generation, packaging, and deployment automation`_

## Responsibility

Orchestrates the end-to-end lifecycle of LLM-generated web applications: `BuilderService` validates and sanitizes natural-language build requests, invokes an agent to generate code, packages artifacts (ZIP/Lambda), and persists them via cloud storage and optionally GitLab; `DeployerService` retrieves those artifacts and handles container deployment, status checks, and rollback; `GitLabPusher` syncs build outputs to GitLab repositories. The module composes storage abstractions from `services/cloud` (e.g., S3-backed clients) to provide upload/download primitives needed by both build and deploy flows.

## Public surface

- `BuilderService`
- `DeployerService`
- `GitLabPusher`
- `_validate_build_request`
- `_sanitize_requirements`

## Collaborators

- `services/cloud`
- `agent`

## Files in this module

| File | Purpose | Exports |
|---|---|---|
| `services/__init__.py` | This is an empty Python package initializer for the services module. It allows the services direc… | — |
| `services/builder.py` | This file orchestrates the end-to-end process of generating web applications from natural languag… | `BuilderService`, `_validate_build_request`, `_sanitize_requirements` |
| `services/deployer.py` | This file implements a DeployerService that orchestrates the complete deployment workflow: downlo… | `DeployerService` |
| `services/gitlab_pusher.py` | Provides a service for pushing build artifacts to GitLab repositories via REST API. Handles proje… | `GitLabPusher` |

---

See also: [Modules index](index.md) — every module in this run.
