# Sequence flow — `POST` `/api/deploy`

_Source: `app.py:393` · Framework: `fastapi` · Handler: `app.py::deploy_build`_

3 rendered call-graph hop(s) from `deploy_build` (flow has 9 raw step(s) at depths up to 2; 5 filtered as decorators, builtins, helpers, or self-edges). Weakest step confidence 0.50.

**Participants:** Client → API → fn: deploy_build → Module: app → fn: DeployResponse

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant API as API
    participant fn_deploy_build as fn: deploy_build
    participant Module_app as Module: app
    participant fn_DeployResponse as fn: DeployResponse

    Client->>API: POST /api/deploy
    fn_deploy_build->>Module_app: service() (?)
    fn_deploy_build->>fn_DeployResponse: DeployResponse()
    fn_deploy_build->>fn_DeployResponse: DeployResponse()
    API-->>Client: response

    %% confidence per step: [0.5, 1.0, 1.0]
```

## Step-by-step (raw call edges)

Every call edge the static-analysis pass identified for this handler, including ones the diagram suppressed as noise (HTTP-verb decorators, Python builtins, helpers like `Depends`/`Field`, common collection methods, and self-edges). The `Resolved` column tells you whether the callee was matched to a real chunk in this codebase.

| # | Depth | Caller | Callee | Participant | Resolved | Confidence | Source |
|---|---|---|---|---|---|---|---|
| 1 | 1 | `app.py::deploy_build` | `post` | `app.py` | no | 0.50 | `app.py:393` |
| 2 | 1 | `app.py::deploy_build` | `app.py::deploy_build` | `app.py` | yes | 1.00 | `app.py:394` |
| 3 | 1 | `app.py::deploy_build` | `service` | `app.py` | no | 0.50 | `app.py:395` |
| 4 | 1 | `app.py::deploy_build` | `HTTPException` | `app.py` | no | 0.50 | `app.py:401` |
| 5 | 1 | `app.py::deploy_build` | `HTTPException` | `app.py` | no | 0.50 | `app.py:407` |
| 6 | 1 | `app.py::deploy_build` | `app.py::deploy_build` | `app.py` | yes | 1.00 | `app.py:413` |
| 7 | 1 | `app.py::deploy_build` | `app.py::DeployResponse` | `app.py` | yes | 1.00 | `app.py:419` |
| 8 | 1 | `app.py::deploy_build` | `app.py::DeployResponse` | `app.py` | yes | 1.00 | `app.py:436` |
| 9 | 2 | `app.py::DeployResponse` | `app.py::DeployResponse` | `app.py` | yes | 0.85 | `app.py:188` |

---

See also: [API reference](../../api-reference/routes/post__api_deploy.md) — request / response schema, parameters, and OpenAPI fragment.
