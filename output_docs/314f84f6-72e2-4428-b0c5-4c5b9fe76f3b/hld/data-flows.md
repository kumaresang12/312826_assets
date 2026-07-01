# code-analyser-repo-cgdxua87 — Data Flows

The data-flows page traces five representative request paths from HTTP entry through to their terminal side-effect surfaces—persistence, external service calls, or S3 artifact operations. All flows originate in `app.py`, suggesting a single-file composition root with no separate routing or handler layer; `POST /api/build` and `POST /api/query` each traverse 24 steps before completing, while simpler operations like `GET /api/builds/{build_path:path}/presigned` touch only six. The substrate records zero middleware invocations, meaning cross-cutting concerns—auth, logging, error normalization—either live inline within each handler or are absent entirely.

Two flows dominate complexity: `create_build` and `process_query` each fan out across two dozen internal calls, indicating either deep nesting of business logic or orchestration of multiple persistence and service boundaries within a single request scope. Deployment operations (`deploy_build`, `rollback_deployment`) sit at 9 and 11 steps respectively, hinting at a narrower side-effect surface—likely credential checks, database updates, and notification dispatches. The confidence score of 0.6 across all traces reflects static analysis limits when orchestration logic branches on runtime state or external availability.

Detailed step-by-step call chains, parameter flows, and branching conditions appear in the tables and sequence diagrams below. For the HTTP contract and parameter schemas that initiate these flows, see **Reference → API Endpoints**; for the underlying resource lifecycle and state transitions, consult **Operations → Deployment Model**.

_Showing the 5 longest flows of 11 detected._

### `POST /api/build`

Entry point: `app.py::create_build` · 24 step(s) · confidence 0.60

| Depth | Caller | Callee |
|---|---|---|
| 1 | `app.py::create_build` | `post` |
| 1 | `app.py::create_build` | `app.py::create_build` |
| 1 | `app.py::create_build` | `Form` |
| 1 | `app.py::create_build` | `Form` |
| 1 | `app.py::create_build` | `File` |
| 1 | `app.py::create_build` | `documents` |
| 1 | `app.py::create_build` | `strip` |
| 1 | `app.py::create_build` | `HTTPException` |
| 1 | `app.py::create_build` | `HTTPException` |
| 1 | `app.py::create_build` | `app.py::extract_file_context` |
| 1 | `app.py::create_build` | `generate_build` |
| 1 | `app.py::create_build` | `strip` |
| … | _and 12 more steps_ | |


### `POST /api/query`

Entry point: `app.py::process_query` · 24 step(s) · confidence 0.60

| Depth | Caller | Callee |
|---|---|---|
| 1 | `app.py::process_query` | `post` |
| 1 | `app.py::process_query` | `app.py::process_query` |
| 1 | `app.py::process_query` | `Form` |
| 1 | `app.py::process_query` | `Form` |
| 1 | `app.py::process_query` | `Form` |
| 1 | `app.py::process_query` | `Form` |
| 1 | `app.py::process_query` | `Form` |
| 1 | `app.py::process_query` | `Form` |
| 1 | `app.py::process_query` | `Form` |
| 1 | `app.py::process_query` | `Form` |
| 1 | `app.py::process_query` | `Form` |
| 1 | `app.py::process_query` | `File` |
| … | _and 12 more steps_ | |


### `POST /api/deploy/rollback`

Entry point: `app.py::rollback_deployment` · 11 step(s) · confidence 0.60

| Depth | Caller | Callee |
|---|---|---|
| 1 | `app.py::rollback_deployment` | `post` |
| 1 | `app.py::rollback_deployment` | `app.py::rollback_deployment` |
| 1 | `app.py::rollback_deployment` | `Form` |
| 1 | `app.py::rollback_deployment` | `Form` |
| 1 | `app.py::rollback_deployment` | `HTTPException` |
| 1 | `app.py::rollback_deployment` | `rollback` |
| 1 | `app.py::rollback_deployment` | `app.py::DeployResponse` |
| 2 | `services/cloud/aws.py::AWSECSDeployer.rollback` | `services/cloud/base.py::DeploymentResult` |
| 2 | `services/cloud/aws.py::AWSECSDeployer.rollback` | `services/cloud/base.py::DeploymentResult` |
| 2 | `services/cloud/aws.py::AWSECSDeployer.rollback` | `services/cloud/base.py::DeploymentResult` |
| 2 | `app.py::DeployResponse` | `app.py::DeployResponse` |


### `POST /api/deploy`

Entry point: `app.py::deploy_build` · 9 step(s) · confidence 0.60

| Depth | Caller | Callee |
|---|---|---|
| 1 | `app.py::deploy_build` | `post` |
| 1 | `app.py::deploy_build` | `app.py::deploy_build` |
| 1 | `app.py::deploy_build` | `service` |
| 1 | `app.py::deploy_build` | `HTTPException` |
| 1 | `app.py::deploy_build` | `HTTPException` |
| 1 | `app.py::deploy_build` | `app.py::deploy_build` |
| 1 | `app.py::deploy_build` | `app.py::DeployResponse` |
| 1 | `app.py::deploy_build` | `app.py::DeployResponse` |
| 2 | `app.py::DeployResponse` | `app.py::DeployResponse` |


### `GET /api/builds/{build_path:path}/presigned`

Entry point: `app.py::get_build_presigned_url` · 6 step(s) · confidence 0.60

| Depth | Caller | Callee |
|---|---|---|
| 1 | `app.py::get_build_presigned_url` | `get` |
| 1 | `app.py::get_build_presigned_url` | `app.py::get_build_presigned_url` |
| 1 | `app.py::get_build_presigned_url` | `HTTPException` |
| 1 | `app.py::get_build_presigned_url` | `HTTPException` |
| 1 | `app.py::get_build_presigned_url` | `get_presigned_urls_for_build` |
| 1 | `app.py::get_build_presigned_url` | `HTTPException` |



---

**Related surfaces.** [Workflows (full sequence diagrams)](../workflows/index.md) · [Reference (per-route detail)](../reference/index.md)
