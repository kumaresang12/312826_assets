# Sequence flow — `GET` `/api/deploy/{deployment_id}/status`

_Source: `app.py:457` · Framework: `fastapi` · Handler: `app.py::deployment_status`_

2 rendered call-graph hop(s) from `deployment_status` (flow has 6 raw step(s) at depths up to 2; 3 filtered as decorators, builtins, helpers, or self-edges). Weakest step confidence 0.50.

**Participants:** Client → API → fn: deployment_status → Module: app → fn: DeployResponse

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant API as API
    participant fn_deployment_status as fn: deployment_status
    participant Module_app as Module: app
    participant fn_DeployResponse as fn: DeployResponse

    Client->>API: GET /api/deploy/{deployment_id}/status
    fn_deployment_status->>Module_app: get_status() (?)
    fn_deployment_status->>fn_DeployResponse: DeployResponse()
    API-->>Client: response

    %% confidence per step: [0.5, 1.0]
```

## Step-by-step (raw call edges)

Every call edge the static-analysis pass identified for this handler, including ones the diagram suppressed as noise (HTTP-verb decorators, Python builtins, helpers like `Depends`/`Field`, common collection methods, and self-edges). The `Resolved` column tells you whether the callee was matched to a real chunk in this codebase.

| # | Depth | Caller | Callee | Participant | Resolved | Confidence | Source |
|---|---|---|---|---|---|---|---|
| 1 | 1 | `app.py::deployment_status` | `get` | `app.py` | no | 0.50 | `app.py:457` |
| 2 | 1 | `app.py::deployment_status` | `app.py::deployment_status` | `app.py` | yes | 1.00 | `app.py:458` |
| 3 | 1 | `app.py::deployment_status` | `HTTPException` | `app.py` | no | 0.50 | `app.py:461` |
| 4 | 1 | `app.py::deployment_status` | `get_status` | `app.py` | no | 0.50 | `app.py:463` |
| 5 | 1 | `app.py::deployment_status` | `app.py::DeployResponse` | `app.py` | yes | 1.00 | `app.py:464` |
| 6 | 2 | `app.py::DeployResponse` | `app.py::DeployResponse` | `app.py` | yes | 0.85 | `app.py:188` |

---

See also: [API reference](../../api-reference/routes/get__api_deploy_deployment_id_status.md) — request / response schema, parameters, and OpenAPI fragment.
