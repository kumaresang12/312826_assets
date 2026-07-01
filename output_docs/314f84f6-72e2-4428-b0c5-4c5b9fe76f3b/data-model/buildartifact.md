# Entity — `BuildArtifact`

_Source: `services/cloud/base.py:15` · Qualified name: `services/cloud/base.py::BuildArtifact` · Persistence: transient (🧱)_

**Annotations:** `dataclass`

## Focused diagram

_No relations to render — this entity has no typed relations to other entities in the codebase, and no other entity references it. See the fields table below for its standalone shape._

## Fields

| Name | Type | Optional | PK | FK | Relation |
|---|---|---|---|---|---|
| `build_number` | `str` | no | — | — | — |
| `project_name` | `str` | no | — | — | — |
| `local_path` | `str` | no | — | — | — |
| `remote_path` | `str` | yes | — | — | — |
| `files` | `list` | yes | — | — | — |

## Outbound relations

_No outbound relations._

## Inbound relations

_No other entity in this codebase references this entity._

---

See also: [Data model index](index.md) — full ER diagram and entities table.
