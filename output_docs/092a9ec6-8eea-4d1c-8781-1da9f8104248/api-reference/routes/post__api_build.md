# `POST` `/api/build`

_Source: `app.py:309` · Framework: `fastapi` · Handler: `app.py::create_build`_

**Generate application code from product requirements and upload build to S3.**

Accepts product requirements as a form field plus optional architecture/design
    documents (PDF, DOCX, TXT, MD) as file uploads. The tech stack is always
    Python FastAPI backend + simple HTML frontend — uploaded files provide
    additional context but cannot change this constraint.

**Tags:** `api`

## Request body

Type: `List[UploadFile]`

## Responses

| Status | Type | Description |
|---|---|---|
| `200` | [`BuildResponse`](../../data-model/buildresponse.md) | Successful response |
| `422` | — | Validation error |
| `503` | — | HTTP 503 |

## Raised exceptions
- `HTTPException(422)`
- `HTTPException(503)`

---

See also: [Sequence flow](../../flows/post__api_build.md) — call-graph walk from this handler with participant attribution.
