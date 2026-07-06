# `GET` `/api/builds/{build_path:path}/presigned`

_Source: `app.py:439` · Framework: `fastapi` · Handler: `app.py::get_build_presigned_url`_

**Generate a presigned S3 URL for a specific build directory listing.**

Returns presigned download URLs for every file in the given S3 prefix,
    allowing the user to browse or download all generated build artefacts.

**Tags:** `api`

## Parameters

| Name | In | Type | Required | Default | Description |
|---|---|---|---|---|---|
| `build_path` | `path` | `str` | yes | — | — |
| `expiry` | `query` | `int` | no | `3600` | — |

## Responses

| Status | Type | Description |
|---|---|---|
| `200` | — | Successful response |
| `404` | — | Not found |
| `422` | — | Validation error |
| `503` | — | HTTP 503 |

## Raised exceptions
- `HTTPException(404)`
- `HTTPException(422)`
- `HTTPException(503)`

---

See also: [Sequence flow](../../flows/get__api_builds_build_path_path_presigned.md) — call-graph walk from this handler with participant attribution.
