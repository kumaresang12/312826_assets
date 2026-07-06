# Entity — `AgentState`

_Source: `agent.py:13` · Qualified name: `agent.py::AgentState` · Persistence: unknown_

**Annotations:** `python-class`

## Focused diagram

_No relations to render — this entity has no typed relations to other entities in the codebase, and no other entity references it. See the fields table below for its standalone shape._

## Fields

| Name | Type | Optional | PK | FK | Relation |
|---|---|---|---|---|---|
| `messages` | `Annotated[List, operator.add]` | no | — | — | — |
| `user_query` | `str` | no | — | — | — |
| `file_context` | `str` | no | — | — | — |
| `agent_type_override` | `str` | no | — | — | — |
| `output_format` | `str` | no | — | — | — |
| `extra_instructions` | `str` | no | — | — | — |

## Outbound relations

_No outbound relations._

## Inbound relations

_No other entity in this codebase references this entity._

---

See also: [Data model index](index.md) — full ER diagram and entities table.
