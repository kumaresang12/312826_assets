# `GET` `/api/builds`

_Source: `app.py:379` · Framework: `fastapi` · Handler: `app.py::list_builds`_

**List available builds in S3.**

**Tags:** `api`

## Parameters

| Name | In | Type | Required | Default | Description |
|---|---|---|---|---|---|
| `project_name` | `query` | `str` | no | `""` | — |

## Responses

| Status | Type | Description |
|---|---|---|
| `200` | — | Successful response |
| `503` | — | HTTP 503 |

## Raised exceptions
- `HTTPException(503)`
