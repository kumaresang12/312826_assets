# Sequence flow — `GET` `/agents`

_Source: `app.py:213` · Framework: `fastapi` · Handler: `app.py::agents_frontend`_

1 rendered call-graph hop(s) from `agents_frontend` (flow has 3 raw step(s) at depths up to 1; 2 filtered as decorators, builtins, helpers, or self-edges). Weakest step confidence 0.50.

**Participants:** Client → API → fn: agents_frontend → Module: app

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant API as API
    participant fn_agents_frontend as fn: agents_frontend
    participant Module_app as Module: app

    Client->>API: GET /agents
    fn_agents_frontend->>Module_app: FileResponse() (?)
    API-->>Client: response

    %% confidence per step: [0.5]
```

## Step-by-step (raw call edges)

Every call edge the static-analysis pass identified for this handler, including ones the diagram suppressed as noise (HTTP-verb decorators, Python builtins, helpers like `Depends`/`Field`, common collection methods, and self-edges). The `Resolved` column tells you whether the callee was matched to a real chunk in this codebase.

| # | Depth | Caller | Callee | Participant | Resolved | Confidence | Source |
|---|---|---|---|---|---|---|---|
| 1 | 1 | `app.py::agents_frontend` | `get` | `app.py` | no | 0.50 | `app.py:213` |
| 2 | 1 | `app.py::agents_frontend` | `app.py::agents_frontend` | `app.py` | yes | 1.00 | `app.py:214` |
| 3 | 1 | `app.py::agents_frontend` | `FileResponse` | `app.py` | no | 0.50 | `app.py:216` |

---

See also: [API reference](../../api-reference/routes/get__agents.md) — request / response schema, parameters, and OpenAPI fragment.
