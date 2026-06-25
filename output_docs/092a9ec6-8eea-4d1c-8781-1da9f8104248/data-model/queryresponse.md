# Entity — `QueryResponse`

_Source: `app.py:131` · Qualified name: `app.py::QueryResponse` · Persistence: transient (🧱)_

**Annotations:** `pydantic.BaseModel`

## Focused diagram

_No relations to render — this entity has no typed relations to other entities in the codebase, and no other entity references it. See the fields table below for its standalone shape._

## Fields

| Name | Type | Optional | PK | FK | Relation |
|---|---|---|---|---|---|
| `success` | `bool` | no | — | — | — |
| `html_content` | `str` | yes | — | — | — |
| `md_content` | `str` | yes | — | — | — |
| `output_format` | `str` | yes | — | — | — |
| `agent_type` | `Optional[str]` | yes | — | — | — |
| `files_processed` | `int` | yes | — | — | — |
| `error` | `Optional[str]` | yes | — | — | — |

## Outbound relations

_No outbound relations._

## Inbound relations

_No other entity in this codebase references this entity._

## Used by routes

API endpoints whose request or response schema references this entity (detected from `RouteDetail.request_body.ref_entity` / `RouteResponse.ref_entity`).

| Method | Path | Where | Source |
|---|---|---|---|
| `POST` | [/api/query](../api-reference/routes/post__api_query.md) | response 200 | `app.py:241` |

---

See also: [Data model index](index.md) — full ER diagram and entities table.
