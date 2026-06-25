# `GET` `/api/deploy/{deployment_id}/status`

_Source: `app.py:457` · Framework: `fastapi` · Handler: `app.py::deployment_status`_

**Check the status of a running deployment.**

**Tags:** `api`

## Parameters

| Name | In | Type | Required | Default | Description |
|---|---|---|---|---|---|
| `deployment_id` | `path` | `str` | yes | — | — |

## Responses

| Status | Type | Description |
|---|---|---|
| `200` | [`DeployResponse`](../../data-model/deployresponse.md) | Successful response |
| `503` | — | HTTP 503 |

## Raised exceptions
- `HTTPException(503)`

---

See also: [Sequence flow](../../flows/get__api_deploy_deployment_id_status.md) — call-graph walk from this handler with participant attribution.
