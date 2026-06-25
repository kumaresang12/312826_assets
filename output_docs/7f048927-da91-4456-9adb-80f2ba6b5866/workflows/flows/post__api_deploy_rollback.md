# Sequence flow — `POST` `/api/deploy/rollback`

_Source: `app.py:480` · Framework: `fastapi` · Handler: `app.py::rollback_deployment`_

5 rendered call-graph hop(s) from `rollback_deployment` (flow has 11 raw step(s) at depths up to 2; 5 filtered as decorators, builtins, helpers, or self-edges). Weakest step confidence 0.50.

**Participants:** Client → API → fn: rollback_deployment → Module: app → fn: DeployResponse → Service: AWSECSDeployer → Service: DeploymentResult

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant API as API
    participant fn_rollback_deployment as fn: rollback_deployment
    participant Module_app as Module: app
    participant fn_DeployResponse as fn: DeployResponse
    participant Service_AWSECSDeployer as Service: AWSECSDeployer
    participant Service_DeploymentResult as Service: DeploymentResult

    Client->>API: POST /api/deploy/rollback
    fn_rollback_deployment->>Module_app: rollback() (?)
    fn_rollback_deployment->>fn_DeployResponse: DeployResponse()
    Service_AWSECSDeployer->>Service_DeploymentResult: DeploymentResult()
    Service_AWSECSDeployer->>Service_DeploymentResult: DeploymentResult()
    Service_AWSECSDeployer->>Service_DeploymentResult: DeploymentResult()
    API-->>Client: response

    %% confidence per step: [0.5, 1.0, 0.85, 0.85, 0.85]
```

## Step-by-step (raw call edges)

Every call edge the static-analysis pass identified for this handler, including ones the diagram suppressed as noise (HTTP-verb decorators, Python builtins, helpers like `Depends`/`Field`, common collection methods, and self-edges). The `Resolved` column tells you whether the callee was matched to a real chunk in this codebase.

| # | Depth | Caller | Callee | Participant | Resolved | Confidence | Source |
|---|---|---|---|---|---|---|---|
| 1 | 1 | `app.py::rollback_deployment` | `post` | `app.py` | no | 0.50 | `app.py:480` |
| 2 | 1 | `app.py::rollback_deployment` | `app.py::rollback_deployment` | `app.py` | yes | 1.00 | `app.py:481` |
| 3 | 1 | `app.py::rollback_deployment` | `Form` | `app.py` | no | 0.50 | `app.py:482` |
| 4 | 1 | `app.py::rollback_deployment` | `Form` | `app.py` | no | 0.50 | `app.py:483` |
| 5 | 1 | `app.py::rollback_deployment` | `HTTPException` | `app.py` | no | 0.50 | `app.py:487` |
| 6 | 1 | `app.py::rollback_deployment` | `rollback` | `app.py` | no | 0.50 | `app.py:489` |
| 7 | 1 | `app.py::rollback_deployment` | `app.py::DeployResponse` | `app.py` | yes | 1.00 | `app.py:490` |
| 8 | 2 | `services/cloud/aws.py::AWSECSDeployer.rollback` | `services/cloud/base.py::DeploymentResult` | `services` | yes | 0.85 | `services/cloud/aws.py:650` |
| 9 | 2 | `services/cloud/aws.py::AWSECSDeployer.rollback` | `services/cloud/base.py::DeploymentResult` | `services` | yes | 0.85 | `services/cloud/aws.py:667` |
| 10 | 2 | `services/cloud/aws.py::AWSECSDeployer.rollback` | `services/cloud/base.py::DeploymentResult` | `services` | yes | 0.85 | `services/cloud/aws.py:681` |
| 11 | 2 | `app.py::DeployResponse` | `app.py::DeployResponse` | `app.py` | yes | 0.85 | `app.py:188` |

---

See also: [API reference](../../api-reference/routes/post__api_deploy_rollback.md) — request / response schema, parameters, and OpenAPI fragment.
