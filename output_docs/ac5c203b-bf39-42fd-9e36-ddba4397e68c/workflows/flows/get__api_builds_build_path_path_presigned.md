# Sequence flow — `GET` `/api/builds/{build_path:path}/presigned`

_Source: `app.py:439` · Framework: `fastapi` · Handler: `app.py::get_build_presigned_url`_

1 rendered call-graph hop(s) from `get_build_presigned_url` (flow has 6 raw step(s) at depths up to 1; 5 filtered as decorators, builtins, helpers, or self-edges). Weakest step confidence 0.50.

**Participants:** Client → API → fn: get_build_presigned_url → Module: app

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant API as API
    participant fn_get_build_presigned_url as fn: get_build_presigned_url
    participant Module_app as Module: app

    Client->>API: GET /api/builds/{build_path:path}/presigned
    fn_get_build_presigned_url->>Module_app: get_presigned_urls_for_build() (?)
    API-->>Client: response

    %% confidence per step: [0.5]
```

## Step-by-step (raw call edges)

Every call edge the static-analysis pass identified for this handler, including ones the diagram suppressed as noise (HTTP-verb decorators, Python builtins, helpers like `Depends`/`Field`, common collection methods, and self-edges). The `Resolved` column tells you whether the callee was matched to a real chunk in this codebase.

| # | Depth | Caller | Callee | Participant | Resolved | Confidence | Source |
|---|---|---|---|---|---|---|---|
| 1 | 1 | `app.py::get_build_presigned_url` | `get` | `app.py` | no | 0.50 | `app.py:439` |
| 2 | 1 | `app.py::get_build_presigned_url` | `app.py::get_build_presigned_url` | `app.py` | yes | 1.00 | `app.py:440` |
| 3 | 1 | `app.py::get_build_presigned_url` | `HTTPException` | `app.py` | no | 0.50 | `app.py:447` |
| 4 | 1 | `app.py::get_build_presigned_url` | `HTTPException` | `app.py` | no | 0.50 | `app.py:449` |
| 5 | 1 | `app.py::get_build_presigned_url` | `get_presigned_urls_for_build` | `app.py` | no | 0.50 | `app.py:451` |
| 6 | 1 | `app.py::get_build_presigned_url` | `HTTPException` | `app.py` | no | 0.50 | `app.py:453` |

---

See also: [API reference](../../api-reference/routes/get__api_builds_build_path_path_presigned.md) — request / response schema, parameters, and OpenAPI fragment.
