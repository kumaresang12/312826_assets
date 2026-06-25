# Entity — `DeployResponse`

_Source: `app.py:188` · Qualified name: `app.py::DeployResponse` · Persistence: transient (🧱)_

**Annotations:** `pydantic.BaseModel`

## Focused diagram

_No relations to render — this entity has no typed relations to other entities in the codebase, and no other entity references it. See the fields table below for its standalone shape._

## Fields

| Name | Type | Optional | PK | FK | Relation |
|---|---|---|---|---|---|
| `success` | `bool` | no | — | — | — |
| `deployment_id` | `str` | yes | — | — | — |
| `build_number` | `str` | yes | — | — | — |
| `cloud_provider` | `str` | yes | — | — | — |
| `service_name` | `str` | yes | — | — | — |
| `cluster_name` | `str` | yes | — | — | — |
| `task_definition` | `str` | yes | — | — | — |
| `image_uri` | `str` | yes | — | — | — |
| `app_url` | `str` | yes | — | — | — |
| `status` | `str` | yes | — | — | — |
| `health_check` | `str` | yes | — | — | — |
| `message` | `str` | yes | — | — | — |
| `timestamp` | `str` | yes | — | — | — |
| `error` | `Optional[str]` | yes | — | — | — |

## Outbound relations

_No outbound relations._

## Inbound relations

_No other entity in this codebase references this entity._

## Used by routes

API endpoints whose request or response schema references this entity (detected from `RouteDetail.request_body.ref_entity` / `RouteResponse.ref_entity`).

| Method | Path | Where | Source |
|---|---|---|---|
| `POST` | [/api/deploy](../api-reference/routes/post__api_deploy.md) | response 200 | `app.py:393` |
| `POST` | [/api/deploy/rollback](../api-reference/routes/post__api_deploy_rollback.md) | response 200 | `app.py:480` |
| `GET` | [/api/deploy/{deployment_id}/status](../api-reference/routes/get__api_deploy_deployment_id_status.md) | response 200 | `app.py:457` |

---

See also: [Data model index](index.md) — full ER diagram and entities table.
