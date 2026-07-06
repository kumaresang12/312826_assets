# `POST` `/api/query`

_Source: `app.py:241` · Framework: `fastapi` · Handler: `app.py::process_query`_

**Process user query with optional file uploads and advanced options.**

**Tags:** `api`

## Request body

Type: `List[UploadFile]`

## Responses

| Status | Type | Description |
|---|---|---|
| `200` | [`QueryResponse`](../../data-model/queryresponse.md) | Successful response |
| `503` | — | HTTP 503 |

## Raised exceptions
- `HTTPException(503)`

---

See also: [Sequence flow](../../flows/post__api_query.md) — call-graph walk from this handler with participant attribution.
