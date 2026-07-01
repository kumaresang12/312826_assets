# AI-driven software delivery automation — natural-language requirements to generated, built, and cloud-deployed applications Documentation — Capability matrix

One row per capability, with its bounded context, the modules that implement it, and the routes it exposes (when an HTTP surface is involved). Routes deep-link into the per-route reference page so readers can pivot from the domain view to the technical contract.

## `ai agent persona definitions for software development lifecycle roles`

| Capability | Modules | Routes |
|---|---|---|
| **agents** | `skills/agents` | — |


## `ai agents platform deployment infrastructure (kubernetes manifests)`

| Capability | Modules | Routes |
|---|---|---|
| **k8s** | `k8s` | — |


## `ai-driven application code generation and multi-cloud deployment automation`

| Capability | Modules | Routes |
|---|---|---|
| **services** | `services` | — |


## `api client tooling / developer environment configuration`

| Capability | Modules | Routes |
|---|---|---|
| **Provides Bruno API client environment configuration for local development** | `bruno/environments` | — |


## `api testing / developer tooling for an assessment and data-analysis query service`

| Capability | Modules | Routes |
|---|---|---|
| **bruno** | `bruno` | — |


## `api testing/documentation collection for an ai-agent-based application generation, build, and deployment platform`

| Capability | Modules | Routes |
|---|---|---|
| **api-collection** | `api-collection` | — |


## `automated code analysis and documentation generation output`

| Capability | Modules | Routes |
|---|---|---|
| **ef2032b6-2b50-4b2d-86b8-ec6d1e49628f** | `output_docs/ef2032b6-2b50-4b2d-86b8-ec6d1e49628f` | — |


## `automated software documentation generation / repository analysis pipeline output`

| Capability | Modules | Routes |
|---|---|---|
| **8aa3672f-6cb5-47d4-b649-36f876ac7c4c** | `output_docs/8aa3672f-6cb5-47d4-b649-36f876ac7c4c` | — |


## `ci/cd pipeline / devops automation`

| Capability | Modules | Routes |
|---|---|---|
| **workflows** | `.github/workflows` | — |


## `cloud infrastructure / deployment orchestration`

| Capability | Modules | Routes |
|---|---|---|
| **cloud** | `services/cloud` | — |


## `multi-agent ai orchestration platform with cloud-based code generation and deployment automation`

| Capability | Modules | Routes |
|---|---|---|
| **Root module of a Multi-Agent AI System that exposes a FastAPI web service (`app** | `.` | `GET /`, `GET /agents`, `GET /api/agents`, `GET /api/builds`, `GET /api/builds/{build_path:path}/presigned`, `GET /api/deploy/{deployment_id}/status`, `GET /api/health`, `POST /api/build`, `POST /api/deploy`, `POST /api/deploy/rollback`, `POST /api/query` |


## `multi-agent testing / developer tooling ui`

| Capability | Modules | Routes |
|---|---|---|
| **ui** | `ui` | — |


## `repository governance / ci configuration`

| Capability | Modules | Routes |
|---|---|---|
| **.github** | `.github` | — |


## `web frontend / presentation layer`

| Capability | Modules | Routes |
|---|---|---|
| **templates** | `templates` | — |

