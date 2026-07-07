# Entity — `DeploymentResult`

_Source: `services/cloud/base.py:25` · Qualified name: `services/cloud/base.py::DeploymentResult` · Persistence: transient (🧱)_

**Annotations:** `dataclass`

## Focused diagram

_No relations to render — this entity has no typed relations to other entities in the codebase, and no other entity references it. See the fields table below for its standalone shape._

## Fields

| Name | Type | Optional | PK | FK | Relation |
|---|---|---|---|---|---|
| `success` | `bool` | no | — | — | — |
| `deployment_id` | `str` | no | — | — | — |
| `build_number` | `str` | no | — | — | — |
| `cloud_provider` | `str` | no | — | — | — |
| `service_name` | `str` | yes | — | — | — |
| `cluster_name` | `str` | yes | — | — | — |
| `task_definition` | `str` | yes | — | — | — |
| `image_uri` | `str` | yes | — | — | — |
| `app_url` | `str` | yes | — | — | — |
| `status` | `str` | yes | — | — | — |
| `health_check` | `str` | yes | — | — | — |
| `message` | `str` | yes | — | — | — |
| `timestamp` | `str` | yes | — | — | — |

## Outbound relations

_No outbound relations._

## Inbound relations

_No other entity in this codebase references this entity._

---

See also: [Data model index](index.md) — full ER diagram and entities table.
