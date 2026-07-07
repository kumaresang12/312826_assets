# code-analyser-repo-wi3tidcg — Data Flows

This page traces the five highest-traffic request flows through the system, each originating in `app.py` and exhibiting zero middleware layers—authentication, rate-limiting, and schema validation occur inline within the route handlers themselves. The two deepest flows, `POST /api/build` and `POST /api/query`, each traverse 24 call steps before returning, suggesting either fan-out to multiple persistence backends or significant computational work within the handler scope; both entry points invoke first-callees of the same name, indicating a thin routing façade over orchestration logic. In contrast, `POST /api/deploy/rollback` and `POST /api/deploy` complete in 11 and 9 steps respectively, hinting at simpler state transitions or narrower side-effect surfaces.

The absence of middleware composition forces cross-cutting concerns into each of the 11 documented flows, creating potential duplication and a higher maintenance burden when authorization rules or observability hooks evolve. The confidence score of 0.6 for all top flows reflects static analysis limitations—dynamic dispatch, reflection, or late-bound plugin invocation may introduce runtime hops not visible in the call graph. The presigned-URL endpoint at `GET /api/builds/{build_path:path}/presigned` exhibits the shallowest trace (6 steps), consistent with a delegation pattern that offloads blob retrieval to an external storage service.

Concrete route signatures, handler call graphs, and persistence touchpoints for each flow appear in the diagrams and tables below. Related runtime behavior—latency profiles, resource contention, transaction boundaries—is covered in **Operations**, while handler dependency injection and initialization order live in **Reference > Codebase Guide**.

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
