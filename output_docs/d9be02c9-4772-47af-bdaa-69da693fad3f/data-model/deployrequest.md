# Entity — `DeployRequest`

_Source: `app.py:162` · Qualified name: `app.py::DeployRequest` · Persistence: transient (🧱)_

**Annotations:** `pydantic.BaseModel`

## Focused diagram

_No relations to render — this entity has no typed relations to other entities in the codebase, and no other entity references it. See the fields table below for its standalone shape._

## Fields

| Name | Type | Optional | PK | FK | Relation |
|---|---|---|---|---|---|
| `build_s3_path` | `str` | no | — | — | — |
| `build_number` | `str` | no | — | — | — |
| `environment` | `str` | yes | — | — | — |
| `cloud_provider` | `str` | yes | — | — | — |
| `service_config` | `Optional[dict]` | yes | — | — | — |

## Outbound relations

_No outbound relations._

## Inbound relations

_No other entity in this codebase references this entity._

## Used by routes

API endpoints whose request or response schema references this entity (detected from `RouteDetail.request_body.ref_entity` / `RouteResponse.ref_entity`).

| Method | Path | Where | Source |
|---|---|---|---|
| `POST` | [/api/deploy](../api-reference/routes/post__api_deploy.md) | request body | `app.py:393` |

---

See also: [Data model index](index.md) — full ER diagram and entities table.
