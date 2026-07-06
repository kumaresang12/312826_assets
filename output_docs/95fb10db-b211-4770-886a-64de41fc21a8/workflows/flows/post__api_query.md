# Sequence flow — `POST` `/api/query`

_Source: `app.py:241` · Framework: `fastapi` · Handler: `app.py::process_query`_

9 rendered call-graph hop(s) from `process_query` (flow has 24 raw step(s) at depths up to 2; 13 filtered as decorators, builtins, helpers, or self-edges). Weakest step confidence 0.50.

**Participants:** Client → API → fn: process_query → Module: app → fn: extract_file_context → fn: build_extra_instructions → fn: extract_html_content → fn: clean_markdown → fn: QueryResponse

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant API as API
    participant fn_process_query as fn: process_query
    participant Module_app as Module: app
    participant fn_extract_file_context as fn: extract_file_context
    participant fn_build_extra_instructions as fn: build_extra_instructions
    participant fn_extract_html_content as fn: extract_html_content
    participant fn_clean_markdown as fn: clean_markdown
    participant fn_QueryResponse as fn: QueryResponse

    Client->>API: POST /api/query
    fn_process_query->>Module_app: _resolve_agent_type() (?)
    fn_process_query->>Module_app: _resolve_output_format() (?)
    fn_process_query->>fn_extract_file_context: extract_file_context()
    fn_process_query->>fn_build_extra_instructions: build_extra_instructions()
    fn_process_query->>Module_app: run_query() (?)
    fn_process_query->>fn_extract_html_content: extract_html_content()
    fn_process_query->>fn_clean_markdown: clean_markdown()
    fn_process_query->>fn_QueryResponse: QueryResponse()
    fn_process_query->>fn_QueryResponse: QueryResponse()
    API-->>Client: response

    %% confidence per step: [0.5, 0.5, 1.0, 1.0, 0.5, 1.0, 1.0, 1.0, 1.0, 0.85]
```

## Step-by-step (raw call edges)

Every call edge the static-analysis pass identified for this handler, including ones the diagram suppressed as noise (HTTP-verb decorators, Python builtins, helpers like `Depends`/`Field`, common collection methods, and self-edges). The `Resolved` column tells you whether the callee was matched to a real chunk in this codebase.

| # | Depth | Caller | Callee | Participant | Resolved | Confidence | Source |
|---|---|---|---|---|---|---|---|
| 1 | 1 | `app.py::process_query` | `post` | `app.py` | no | 0.50 | `app.py:241` |
| 2 | 1 | `app.py::process_query` | `app.py::process_query` | `app.py` | yes | 1.00 | `app.py:242` |
| 3 | 1 | `app.py::process_query` | `Form` | `app.py` | no | 0.50 | `app.py:243` |
| 4 | 1 | `app.py::process_query` | `Form` | `app.py` | no | 0.50 | `app.py:244` |
| 5 | 1 | `app.py::process_query` | `Form` | `app.py` | no | 0.50 | `app.py:245` |
| 6 | 1 | `app.py::process_query` | `Form` | `app.py` | no | 0.50 | `app.py:246` |
| 7 | 1 | `app.py::process_query` | `Form` | `app.py` | no | 0.50 | `app.py:247` |
| 8 | 1 | `app.py::process_query` | `Form` | `app.py` | no | 0.50 | `app.py:248` |
| 9 | 1 | `app.py::process_query` | `Form` | `app.py` | no | 0.50 | `app.py:249` |
| 10 | 1 | `app.py::process_query` | `Form` | `app.py` | no | 0.50 | `app.py:250` |
| 11 | 1 | `app.py::process_query` | `Form` | `app.py` | no | 0.50 | `app.py:251` |
| 12 | 1 | `app.py::process_query` | `File` | `app.py` | no | 0.50 | `app.py:252` |
| 13 | 1 | `app.py::process_query` | `HTTPException` | `app.py` | no | 0.50 | `app.py:256` |
| 14 | 1 | `app.py::process_query` | `_resolve_agent_type` | `app.py` | no | 0.50 | `app.py:259` |
| 15 | 1 | `app.py::process_query` | `_resolve_output_format` | `app.py` | no | 0.50 | `app.py:260` |
| 16 | 1 | `app.py::process_query` | `app.py::extract_file_context` | `app.py` | yes | 1.00 | `app.py:263` |
| 17 | 1 | `app.py::process_query` | `app.py::build_extra_instructions` | `app.py` | yes | 1.00 | `app.py:264` |
| 18 | 1 | `app.py::process_query` | `run_query` | `app.py` | no | 0.50 | `app.py:276` |
| 19 | 1 | `app.py::process_query` | `app.py::extract_html_content` | `app.py` | yes | 1.00 | `app.py:284` |
| 20 | 1 | `app.py::process_query` | `app.py::clean_markdown` | `app.py` | yes | 1.00 | `app.py:285` |
| 21 | 1 | `app.py::process_query` | `app.py::QueryResponse` | `app.py` | yes | 1.00 | `app.py:289` |
| 22 | 1 | `app.py::process_query` | `app.py::QueryResponse` | `app.py` | yes | 1.00 | `app.py:300` |
| 23 | 2 | `app.py::extract_file_context` | `app.py::extract_file_context` | `app.py` | yes | 0.85 | `app.py:522` |
| 24 | 2 | `app.py::extract_file_context` | `app.py::parse_xlsx` | `app.py` | yes | 0.85 | `app.py:549` |

---

See also: [API reference](../../api-reference/routes/post__api_query.md) — request / response schema, parameters, and OpenAPI fragment.
