# Environment — code-analyser-repo-cgdxua87

**34 environment variable(s)** documented from settings-class fields, runtime `os.getenv` / `process.env` reads, and `.env.example`-family files.

Each row aggregates every source we found for the variable: the settings-class field (when one exists, with its declared type / default / required / secret flags) and the call-site citations.

| Variable | Type | Default | Required | Secret | Settings class | Citations |
|---|---|---|---|---|---|---|
| `AGENT_SKILLS_PATH` | `str` | `os.getenv("AGENT_SKILLS_PATH", "./skills/agents")` |   |   | `config.py::Config` | `config.py:24` |
| `AGENT_TYPE` | `str` | `os.getenv("AGENT_TYPE", "")` |   |   | `config.py::Config` | `config.py:23` |
| `AWS_ACCESS_KEY_ID` | `str` | `os.getenv("AWS_ACCESS_KEY_ID", "")` |   |   | `config.py::Config` | `config.py:12` |
| `AWS_REGION` | `str` | `os.getenv("AWS_REGION", "us-east-1")` |   |   | `config.py::Config` | `config.py:14` |
| `AWS_SECRET_ACCESS_KEY` | `str` | `***` |   | 🔒 | `config.py::Config` | `config.py:13` |
| `BEDROCK_CONNECT_TIMEOUT` | `int` | `int(os.getenv("BEDROCK_CONNECT_TIMEOUT", "10"))` |   |   | `config.py::Config` | `config.py:64` |
| `BEDROCK_READ_TIMEOUT` | `int` | `int(os.getenv("BEDROCK_READ_TIMEOUT", "600"))` |   |   | `config.py::Config` | `config.py:63` |
| `BUILDS_BASE_DIR` | `str` | `os.getenv("BUILDS_BASE_DIR", "./builds")` |   |   | `config.py::Config` | `config.py:30` |
| `DEPLOY_TARGET` | `str` | `os.getenv("DEPLOY_TARGET", "lambda").lower().strip()` |   |   | `config.py::Config` | `config.py:42` |
| `ECR_REPO_URI` | `str` | `os.getenv("ECR_REPO_URI", "")` |   |   | `config.py::Config` | `config.py:54` |
| `ECS_CLUSTER_NAME` | `str` | `os.getenv("ECS_CLUSTER_NAME", "")` |   |   | `config.py::Config` | `config.py:52` |
| `ECS_EXECUTION_ROLE_ARN` | `str` | `os.getenv("ECS_EXECUTION_ROLE_ARN", "")` |   |   | `config.py::Config` | `config.py:58` |
| `ECS_SECURITY_GROUPS` | `str` | `os.getenv("ECS_SECURITY_GROUPS", "")` |   |   | `config.py::Config` | `config.py:57` |
| `ECS_SERVICE_NAME` | `str` | `os.getenv("ECS_SERVICE_NAME", "")` |   |   | `config.py::Config` | `config.py:53` |
| `ECS_SUBNETS` | `str` | `os.getenv("ECS_SUBNETS", "")` |   |   | `config.py::Config` | `config.py:56` |
| `ECS_TASK_FAMILY` | `str` | `os.getenv("ECS_TASK_FAMILY", "")` |   |   | `config.py::Config` | `config.py:55` |
| `ECS_TASK_ROLE_ARN` | `str` | `os.getenv("ECS_TASK_ROLE_ARN", "")` |   |   | `config.py::Config` | `config.py:59` |
| `GITLAB_DEFAULT_BRANCH` | `str` | `os.getenv("GITLAB_DEFAULT_BRANCH", "main")` |   |   | `config.py::Config` | `config.py:39` |
| `GITLAB_ENABLED` | `bool` | `os.getenv("GITLAB_ENABLED", "false").lower() == "true"` |   |   | `config.py::Config` | `config.py:35` |
| `GITLAB_NAMESPACE` | `str` | `os.getenv("GITLAB_NAMESPACE", "")` |   |   | `config.py::Config` | `config.py:38` |
| `GITLAB_PAT` | `str` | `os.getenv("GITLAB_PAT", "")` |   |   | `config.py::Config` | `config.py:37` |
| `GITLAB_URL` | `str` | `os.getenv("GITLAB_URL", "https://gitlab.com")` |   |   | `config.py::Config` | `config.py:36` |
| `LAMBDA_FUNCTION_NAME` | `str` | `os.getenv("LAMBDA_FUNCTION_NAME", "")` |   |   | `config.py::Config` | `config.py:45` |
| `LAMBDA_MEMORY` | `int` | `int(os.getenv("LAMBDA_MEMORY", "512"))` |   |   | `config.py::Config` | `config.py:48` |
| `LAMBDA_ROLE_ARN` | `str` | `os.getenv("LAMBDA_ROLE_ARN", "")` |   |   | `config.py::Config` | `config.py:46` |
| `LAMBDA_RUNTIME` | `str` | `os.getenv("LAMBDA_RUNTIME", "python3.11")` |   |   | `config.py::Config` | `config.py:47` |
| `LAMBDA_TIMEOUT` | `int` | `int(os.getenv("LAMBDA_TIMEOUT", "30"))` |   |   | `config.py::Config` | `config.py:49` |
| `MAX_TOKENS` | `int` | `int(os.getenv("MAX_TOKENS", "16384"))` |   |   | `config.py::Config` | `config.py:18` |
| `MODEL_ID` | `str` | `os.getenv("MODEL_ID", "us.anthropic.claude-sonnet-4-5-2025092...` |   |   | `config.py::Config` | `config.py:17` |
| `OUTPUT_FORMAT` | `str` | `os.getenv("OUTPUT_FORMAT", "md").lower().strip()` |   |   | `config.py::Config` | `config.py:27` |
| `S3_BUCKET_NAME` | `str` | `os.getenv("S3_BUCKET_NAME", "")` |   |   | `config.py::Config` | `config.py:31` |
| `S3_BUILDS_PREFIX` | `str` | `os.getenv("S3_BUILDS_PREFIX", "builds")` |   |   | `config.py::Config` | `config.py:32` |
| `TEMPERATURE` | `float` | `float(os.getenv("TEMPERATURE", "0.7"))` |   |   | `config.py::Config` | `config.py:19` |
| `UVICORN_TIMEOUT_KEEP_ALIVE` | `int` | `int(os.getenv("UVICORN_TIMEOUT_KEEP_ALIVE", "120"))` |   |   | `config.py::Config` | `config.py:65` |

## Settings classes

### `config.py::Config` (plain_class)

**34 field(s)** declared at `config.py:12`.

