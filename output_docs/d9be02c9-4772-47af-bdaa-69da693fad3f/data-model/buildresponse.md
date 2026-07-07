# Entity — `BuildResponse`

_Source: `app.py:142` · Qualified name: `app.py::BuildResponse` · Persistence: transient (🧱)_

**Annotations:** `pydantic.BaseModel`

## Focused diagram

_No relations to render — this entity has no typed relations to other entities in the codebase, and no other entity references it. See the fields table below for its standalone shape._

## Fields

| Name | Type | Optional | PK | FK | Relation |
|---|---|---|---|---|---|
| `success` | `bool` | no | — | — | — |
| `build_number` | `str` | yes | — | — | — |
| `project_name` | `str` | yes | — | — | — |
| `description` | `str` | yes | — | — | — |
| `s3_path` | `str` | yes | — | — | — |
| `presigned_url` | `str` | yes | — | — | — |
| `files_count` | `int` | yes | — | — | — |
| `timestamp` | `str` | yes | — | — | — |
| `error` | `Optional[str]` | yes | — | — | — |
| `gitlab_enabled` | `bool` | yes | — | — | — |
| `gitlab_repo_url` | `str` | yes | — | — | — |
| `gitlab_branch` | `str` | yes | — | — | — |
| `gitlab_namespace` | `str` | yes | — | — | — |
| `gitlab_project_url` | `str` | yes | — | — | — |
| `gitlab_project_id` | `int` | yes | — | — | — |

## Outbound relations

_No outbound relations._

## Inbound relations

_No other entity in this codebase references this entity._

## Used by routes

API endpoints whose request or response schema references this entity (detected from `RouteDetail.request_body.ref_entity` / `RouteResponse.ref_entity`).

| Method | Path | Where | Source |
|---|---|---|---|
| `POST` | [/api/build](../api-reference/routes/post__api_build.md) | response 200 | `app.py:309` |

---

See also: [Data model index](index.md) — full ER diagram and entities table.
