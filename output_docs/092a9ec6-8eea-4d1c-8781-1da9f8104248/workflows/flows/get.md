# Sequence flow — `GET` `/`

_Source: `app.py:207` · Framework: `fastapi` · Handler: `app.py::root`_

1 rendered call-graph hop(s) from `root` (flow has 3 raw step(s) at depths up to 1; 2 filtered as decorators, builtins, helpers, or self-edges). Weakest step confidence 0.50.

**Participants:** Client → API → fn: root → Module: app

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant API as API
    participant fn_root as fn: root
    participant Module_app as Module: app

    Client->>API: GET /
    fn_root->>Module_app: FileResponse() (?)
    API-->>Client: response

    %% confidence per step: [0.5]
```

## Step-by-step (raw call edges)

Every call edge the static-analysis pass identified for this handler, including ones the diagram suppressed as noise (HTTP-verb decorators, Python builtins, helpers like `Depends`/`Field`, common collection methods, and self-edges). The `Resolved` column tells you whether the callee was matched to a real chunk in this codebase.

| # | Depth | Caller | Callee | Participant | Resolved | Confidence | Source |
|---|---|---|---|---|---|---|---|
| 1 | 1 | `app.py::root` | `get` | `app.py` | no | 0.50 | `app.py:207` |
| 2 | 1 | `app.py::root` | `app.py::root` | `app.py` | yes | 1.00 | `app.py:208` |
| 3 | 1 | `app.py::root` | `FileResponse` | `app.py` | no | 0.50 | `app.py:210` |

---

See also: [API reference](../../api-reference/routes/get.md) — request / response schema, parameters, and OpenAPI fragment.
