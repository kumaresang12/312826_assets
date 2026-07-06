# `POST` `/api/deploy`

_Source: `app.py:393` · Framework: `fastapi` · Handler: `app.py::deploy_build`_

**Deploy a build from S3 to the target container service (ECS).**

Accepts the S3 build directory and build number, downloads the build,
    builds a Docker image, pushes to ECR, and updates the ECS service.

**Tags:** `api`

## Request body

Type: [`DeployRequest`](../../data-model/deployrequest.md)

| Field | Type | Required |
|---|---|---|
| `build_s3_path` | `str` | yes |
| `build_number` | `str` | yes |
| `environment` | `str` | no |
| `cloud_provider` | `str` | no |
| `service_config` | `Optional[dict]` | no |

## Responses

| Status | Type | Description |
|---|---|---|
| `200` | [`DeployResponse`](../../data-model/deployresponse.md) | Successful response |
| `400` | — | Bad request |
| `503` | — | HTTP 503 |

## Raised exceptions
- `HTTPException(400)`
- `HTTPException(503)`

---

See also: [Sequence flow](../../flows/post__api_deploy.md) — call-graph walk from this handler with participant attribution.
