# Entity — `Config`

_Source: `config.py:8` · Qualified name: `config.py::Config` · Persistence: unknown_

**Annotations:** `python-class`

## Focused diagram

_No relations to render — this entity has no typed relations to other entities in the codebase, and no other entity references it. See the fields table below for its standalone shape._

## Fields

| Name | Type | Optional | PK | FK | Relation |
|---|---|---|---|---|---|
| `AWS_ACCESS_KEY_ID` | `str` | yes | — | — | — |
| `AWS_SECRET_ACCESS_KEY` | `str` | yes | — | — | — |
| `AWS_REGION` | `str` | yes | — | — | — |
| `MODEL_ID` | `str` | yes | — | — | — |
| `MAX_TOKENS` | `int` | yes | — | — | — |
| `TEMPERATURE` | `float` | yes | — | — | — |
| `AGENT_TYPE` | `str` | yes | — | — | — |
| `AGENT_SKILLS_PATH` | `str` | yes | — | — | — |
| `OUTPUT_FORMAT` | `str` | yes | — | — | — |
| `BUILDS_BASE_DIR` | `str` | yes | — | — | — |
| `S3_BUCKET_NAME` | `str` | yes | — | — | — |
| `S3_BUILDS_PREFIX` | `str` | yes | — | — | — |
| `GITLAB_ENABLED` | `bool` | yes | — | — | — |
| `GITLAB_URL` | `str` | yes | — | — | — |
| `GITLAB_PAT` | `str` | yes | — | — | — |
| `GITLAB_NAMESPACE` | `str` | yes | — | — | — |
| `GITLAB_DEFAULT_BRANCH` | `str` | yes | — | — | — |
| `DEPLOY_TARGET` | `str` | yes | — | — | — |
| `LAMBDA_FUNCTION_NAME` | `str` | yes | — | — | — |
| `LAMBDA_ROLE_ARN` | `str` | yes | — | — | — |
| `LAMBDA_RUNTIME` | `str` | yes | — | — | — |
| `LAMBDA_MEMORY` | `int` | yes | — | — | — |
| `LAMBDA_TIMEOUT` | `int` | yes | — | — | — |
| `ECS_CLUSTER_NAME` | `str` | yes | — | — | — |
| `ECS_SERVICE_NAME` | `str` | yes | — | — | — |
| `ECR_REPO_URI` | `str` | yes | — | — | — |
| `ECS_TASK_FAMILY` | `str` | yes | — | — | — |
| `ECS_SUBNETS` | `str` | yes | — | — | — |
| `ECS_SECURITY_GROUPS` | `str` | yes | — | — | — |
| `ECS_EXECUTION_ROLE_ARN` | `str` | yes | — | — | — |
| `ECS_TASK_ROLE_ARN` | `str` | yes | — | — | — |
| `BEDROCK_READ_TIMEOUT` | `int` | yes | — | — | — |
| `BEDROCK_CONNECT_TIMEOUT` | `int` | yes | — | — | — |
| `UVICORN_TIMEOUT_KEEP_ALIVE` | `int` | yes | — | — | — |

## Outbound relations

_No outbound relations._

## Inbound relations

_No other entity in this codebase references this entity._

---

See also: [Data model index](index.md) — full ER diagram and entities table.
