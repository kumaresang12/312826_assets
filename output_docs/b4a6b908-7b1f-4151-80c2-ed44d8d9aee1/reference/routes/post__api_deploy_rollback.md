# `POST` `/api/deploy/rollback`

_Source: `app.py:480` · Framework: `fastapi` · Handler: `app.py::rollback_deployment`_

**Rollback to the previous stable deployment.**

**Tags:** `api`

## Request body

Type: `str`

## Responses

| Status | Type | Description |
|---|---|---|
| `200` | [`DeployResponse`](../../data-model/deployresponse.md) | Successful response |
| `503` | — | HTTP 503 |

## Raised exceptions
- `HTTPException(503)`

---

See also: [Sequence flow](../../flows/post__api_deploy_rollback.md) — call-graph walk from this handler with participant attribution.
