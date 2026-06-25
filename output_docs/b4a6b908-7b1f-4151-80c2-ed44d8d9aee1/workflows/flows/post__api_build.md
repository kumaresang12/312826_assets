# Sequence flow — `POST` `/api/build`

_Source: `app.py:309` · Framework: `fastapi` · Handler: `app.py::create_build`_

7 rendered call-graph hop(s) from `create_build` (flow has 24 raw step(s) at depths up to 1; 17 filtered as decorators, builtins, helpers, or self-edges). Weakest step confidence 0.50.

**Participants:** Client → API → fn: create_build → Module: app → fn: extract_file_context → fn: BuildResponse

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant API as API
    participant fn_create_build as fn: create_build
    participant Module_app as Module: app
    participant fn_extract_file_context as fn: extract_file_context
    participant fn_BuildResponse as fn: BuildResponse

    Client->>API: POST /api/build
    fn_create_build->>Module_app: documents() (?)
    fn_create_build->>fn_extract_file_context: extract_file_context()
    fn_create_build->>Module_app: generate_build() (?)
    fn_create_build->>Module_app: doc() (?)
    fn_create_build->>fn_BuildResponse: BuildResponse()
    fn_create_build->>fn_BuildResponse: BuildResponse()
    fn_create_build->>fn_BuildResponse: BuildResponse()
    API-->>Client: response

    %% confidence per step: [0.5, 1.0, 0.5, 0.5, 1.0, 1.0, 1.0]
```

## Step-by-step (raw call edges)

Every call edge the static-analysis pass identified for this handler, including ones the diagram suppressed as noise (HTTP-verb decorators, Python builtins, helpers like `Depends`/`Field`, common collection methods, and self-edges). The `Resolved` column tells you whether the callee was matched to a real chunk in this codebase.

| # | Depth | Caller | Callee | Participant | Resolved | Confidence | Source |
|---|---|---|---|---|---|---|---|
| 1 | 1 | `app.py::create_build` | `post` | `app.py` | no | 0.50 | `app.py:309` |
| 2 | 1 | `app.py::create_build` | `app.py::create_build` | `app.py` | yes | 1.00 | `app.py:310` |
| 3 | 1 | `app.py::create_build` | `Form` | `app.py` | no | 0.50 | `app.py:311` |
| 4 | 1 | `app.py::create_build` | `Form` | `app.py` | no | 0.50 | `app.py:312` |
| 5 | 1 | `app.py::create_build` | `File` | `app.py` | no | 0.50 | `app.py:313` |
| 6 | 1 | `app.py::create_build` | `documents` | `app.py` | no | 0.50 | `app.py:318` |
| 7 | 1 | `app.py::create_build` | `strip` | `app.py` | no | 0.50 | `app.py:322` |
| 8 | 1 | `app.py::create_build` | `HTTPException` | `app.py` | no | 0.50 | `app.py:323` |
| 9 | 1 | `app.py::create_build` | `HTTPException` | `app.py` | no | 0.50 | `app.py:326` |
| 10 | 1 | `app.py::create_build` | `app.py::extract_file_context` | `app.py` | yes | 1.00 | `app.py:332` |
| 11 | 1 | `app.py::create_build` | `generate_build` | `app.py` | no | 0.50 | `app.py:333` |
| 12 | 1 | `app.py::create_build` | `strip` | `app.py` | no | 0.50 | `app.py:334` |
| 13 | 1 | `app.py::create_build` | `doc` | `app.py` | no | 0.50 | `app.py:339` |
| 14 | 1 | `app.py::create_build` | `get` | `app.py` | no | 0.50 | `app.py:342` |
| 15 | 1 | `app.py::create_build` | `get` | `app.py` | no | 0.50 | `app.py:342` |
| 16 | 1 | `app.py::create_build` | `app.py::BuildResponse` | `app.py` | yes | 1.00 | `app.py:343` |
| 17 | 1 | `app.py::create_build` | `get` | `app.py` | no | 0.50 | `app.py:345` |
| 18 | 1 | `app.py::create_build` | `get` | `app.py` | no | 0.50 | `app.py:350` |
| 19 | 1 | `app.py::create_build` | `get` | `app.py` | no | 0.50 | `app.py:350` |
| 20 | 1 | `app.py::create_build` | `get` | `app.py` | no | 0.50 | `app.py:353` |
| 21 | 1 | `app.py::create_build` | `get` | `app.py` | no | 0.50 | `app.py:354` |
| 22 | 1 | `app.py::create_build` | `get` | `app.py` | no | 0.50 | `app.py:355` |
| 23 | 1 | `app.py::create_build` | `app.py::BuildResponse` | `app.py` | yes | 1.00 | `app.py:358` |
| 24 | 1 | `app.py::create_build` | `app.py::BuildResponse` | `app.py` | yes | 1.00 | `app.py:376` |

---

See also: [API reference](../../api-reference/routes/post__api_build.md) — request / response schema, parameters, and OpenAPI fragment.
