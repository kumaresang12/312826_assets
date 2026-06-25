# AI-driven software development lifecycle automation: multi-agent code generation, packaging, and AWS cloud deployment Documentation — Capability matrix

One row per capability, with its bounded context, the modules that implement it, and the routes it exposes (when an HTTP surface is involved). Routes deep-link into the per-route reference page so readers can pivot from the domain view to the technical contract.

## `ai agent persona definitions for software development lifecycle automation`

| Capability | Modules | Routes |
|---|---|---|
| **agents** | `skills/agents` | — |


## `ai-driven application generation, packaging, and deployment automation`

| Capability | Modules | Routes |
|---|---|---|
| **services** | `services` | — |


## `api testing / assessment & analytics query workflows`

| Capability | Modules | Routes |
|---|---|---|
| **bruno** | `bruno` | — |


## `api testing / developer tooling configuration`

| Capability | Modules | Routes |
|---|---|---|
| **Provides Bruno environment configuration for local API testing/development** | `bruno/environments` | — |


## `api testing/documentation collection for an ai-agent-driven application build, deployment, and query platform`

| Capability | Modules | Routes |
|---|---|---|
| **api-collection** | `api-collection` | — |


## `automated code analysis / documentation generation pipeline output`

| Capability | Modules | Routes |
|---|---|---|
| **ef2032b6-2b50-4b2d-86b8-ec6d1e49628f** | `output_docs/ef2032b6-2b50-4b2d-86b8-ec6d1e49628f` | — |


## `automated code documentation / repository analysis output (subject repo domain: market data processing pipeline)`

| Capability | Modules | Routes |
|---|---|---|
| **8aa3672f-6cb5-47d4-b649-36f876ac7c4c** | `output_docs/8aa3672f-6cb5-47d4-b649-36f876ac7c4c` | — |


## `ci/cd automation and cloud deployment infrastructure`

| Capability | Modules | Routes |
|---|---|---|
| **workflows** | `.github/workflows` | — |


## `cloud infrastructure provisioning and application deployment (storage + container/serverless)`

| Capability | Modules | Routes |
|---|---|---|
| **cloud** | `services/cloud` | — |


## `kubernetes deployment / devops infrastructure for an ai agent microservices platform (sdlc role agents)`

| Capability | Modules | Routes |
|---|---|---|
| **k8s** | `k8s` | — |


## `multi-agent ai orchestration platform for code generation and aws cloud deployment automation`

| Capability | Modules | Routes |
|---|---|---|
| **.** | `.` | `GET /`, `GET /agents`, `GET /api/agents`, `GET /api/builds`, `GET /api/builds/{build_path:path}/presigned`, `GET /api/deploy/{deployment_id}/status`, `GET /api/health`, `POST /api/build`, `POST /api/deploy`, `POST /api/deploy/rollback`, `POST /api/query` |


## `multi-agent system user interface / test console`

| Capability | Modules | Routes |
|---|---|---|
| **ui** | `ui` | — |


## `repository governance / github configuration`

| Capability | Modules | Routes |
|---|---|---|
| **.github** | `.github` | — |


## `web frontend / presentation layer`

| Capability | Modules | Routes |
|---|---|---|
| **templates** | `templates` | — |

