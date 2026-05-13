"""Configuration management for the Agent."""

import os
from dotenv import load_dotenv

load_dotenv()


class Config:
    """Configuration class for AWS Bedrock and agent settings."""

    # AWS Configuration
    # BEDROCK_AUTH_MODE controls how credentials are resolved:
    #   "keys" — require AWS_ACCESS_KEY_ID + AWS_SECRET_ACCESS_KEY (explicit, local dev)
    #   "role" — require an IAM role (instance profile / ECS task role / IRSA); keys are ignored
    #   "auto" — (default) use keys if present, fall back to IAM role automatically
    BEDROCK_AUTH_MODE: str = os.getenv("BEDROCK_AUTH_MODE", "auto").lower().strip()
    AWS_ACCESS_KEY_ID: str = os.getenv("AWS_ACCESS_KEY_ID", "").strip()
    AWS_SECRET_ACCESS_KEY: str = os.getenv("AWS_SECRET_ACCESS_KEY", "").strip()
    AWS_REGION: str = os.getenv("AWS_REGION", "us-east-1").strip()

    # Model Configuration
    MODEL_ID: str = os.getenv(
        "MODEL_ID", "us.anthropic.claude-sonnet-4-5-20250929-v1:0"
    )
    MAX_TOKENS: int = int(os.getenv("MAX_TOKENS", "16384"))
    TEMPERATURE: float = float(os.getenv("TEMPERATURE", "0.7"))

    # Agent Type Configuration
    # Supported: ui_developer, developer, tester, business_analyst, architect, scrum_master, ux_expert, coding_agent, deployment_agent
    AGENT_TYPE: str = os.getenv("AGENT_TYPE", "")
    AGENT_SKILLS_PATH: str = os.getenv("AGENT_SKILLS_PATH", "./skills/agents")

    # Output Format: md (default), html, both
    OUTPUT_FORMAT: str = os.getenv("OUTPUT_FORMAT", "md").lower().strip()

    # Build Configuration (Coding Agent)
    BUILDS_BASE_DIR: str = os.getenv("BUILDS_BASE_DIR", "./builds")
    S3_BUCKET_NAME: str = os.getenv("S3_BUCKET_NAME", "")
    S3_BUILDS_PREFIX: str = os.getenv("S3_BUILDS_PREFIX", "builds")

    # GitLab Push Configuration (optional — set GITLAB_ENABLED=true to activate)
    GITLAB_ENABLED: bool = os.getenv("GITLAB_ENABLED", "false").lower() == "true"
    GITLAB_URL: str = os.getenv("GITLAB_URL", "https://gitlab.com")
    GITLAB_PAT: str = os.getenv("GITLAB_PAT", "")
    GITLAB_NAMESPACE: str = os.getenv("GITLAB_NAMESPACE", "")
    GITLAB_DEFAULT_BRANCH: str = os.getenv("GITLAB_DEFAULT_BRANCH", "main")

    # Deployment target: "lambda" (default, no Docker needed) or "ecs" (requires Docker + CodeBuild)
    DEPLOY_TARGET: str = os.getenv("DEPLOY_TARGET", "lambda").lower().strip()

    # Lambda Deployment Configuration (default deploy target)
    LAMBDA_FUNCTION_NAME: str = os.getenv("LAMBDA_FUNCTION_NAME", "")
    LAMBDA_ROLE_ARN: str = os.getenv("LAMBDA_ROLE_ARN", "")  # auto-created if blank
    LAMBDA_RUNTIME: str = os.getenv("LAMBDA_RUNTIME", "python3.11")
    LAMBDA_MEMORY: int = int(os.getenv("LAMBDA_MEMORY", "512"))
    LAMBDA_TIMEOUT: int = int(os.getenv("LAMBDA_TIMEOUT", "30"))

    # ECS Deployment Configuration (set DEPLOY_TARGET=ecs to use)
    ECS_CLUSTER_NAME: str = os.getenv("ECS_CLUSTER_NAME", "")
    ECS_SERVICE_NAME: str = os.getenv("ECS_SERVICE_NAME", "")
    ECR_REPO_URI: str = os.getenv("ECR_REPO_URI", "")
    ECS_TASK_FAMILY: str = os.getenv("ECS_TASK_FAMILY", "")
    ECS_SUBNETS: str = os.getenv("ECS_SUBNETS", "")
    ECS_SECURITY_GROUPS: str = os.getenv("ECS_SECURITY_GROUPS", "")
    ECS_EXECUTION_ROLE_ARN: str = os.getenv("ECS_EXECUTION_ROLE_ARN", "")
    ECS_TASK_ROLE_ARN: str = os.getenv("ECS_TASK_ROLE_ARN", "")

    # Threadpool / connection-pool sizing
    # Must match ANYIO_CAPACITY_LIMITER in the environment so the boto3 HTTPS
    # pool never becomes the bottleneck.  Default 40 = FastAPI's threadpool default.
    ANYIO_THREADS: int = int(os.getenv("ANYIO_THREADS", "64"))
    UVICORN_WORKERS: int = int(os.getenv("UVICORN_WORKERS", str(os.cpu_count() or 2)))

    # Timeout Configuration (seconds)
    # Code generation can take several minutes for large apps — default 600 s (10 min)
    BEDROCK_READ_TIMEOUT: int = int(os.getenv("BEDROCK_READ_TIMEOUT", "600"))
    BEDROCK_CONNECT_TIMEOUT: int = int(os.getenv("BEDROCK_CONNECT_TIMEOUT", "10"))
    UVICORN_TIMEOUT_KEEP_ALIVE: int = int(
        os.getenv("UVICORN_TIMEOUT_KEEP_ALIVE", "120")
    )

    @classmethod
    def validate(cls) -> bool:
        """Validate AWS credentials according to BEDROCK_AUTH_MODE.

        BEDROCK_AUTH_MODE values:
          "keys" — keys must be present; IAM role is NOT used.
          "role" — IAM role must be present; keys are ignored even if set.
          "auto" — use keys when present, otherwise fall back to IAM role.
        """
        mode = cls.BEDROCK_AUTH_MODE
        if mode not in ("keys", "role", "auto"):
            raise ValueError(
                f"Invalid BEDROCK_AUTH_MODE '{mode}'. "
                "Allowed values: 'keys', 'role', 'auto'."
            )

        if mode == "keys":
            if not (cls.AWS_ACCESS_KEY_ID and cls.AWS_SECRET_ACCESS_KEY):
                raise ValueError(
                    "BEDROCK_AUTH_MODE=keys but AWS_ACCESS_KEY_ID / "
                    "AWS_SECRET_ACCESS_KEY are not set."
                )
            print("AWS auth: using explicit access keys (BEDROCK_AUTH_MODE=keys).")
            return True

        if mode == "role":
            import boto3

            try:
                creds = boto3.Session(region_name=cls.AWS_REGION).get_credentials()
                if creds is not None:
                    print(
                        "AWS auth: using IAM role / credential chain (BEDROCK_AUTH_MODE=role)."
                    )
                    return True
            except Exception:
                pass
            raise ValueError(
                "BEDROCK_AUTH_MODE=role but no IAM role / credential chain could be "
                "resolved. Attach an IAM role to the instance or container."
            )

        # mode == "auto"
        if cls.AWS_ACCESS_KEY_ID and cls.AWS_SECRET_ACCESS_KEY:
            print("AWS auth: using explicit access keys (BEDROCK_AUTH_MODE=auto).")
            return True
        import boto3

        try:
            creds = boto3.Session(region_name=cls.AWS_REGION).get_credentials()
            if creds is not None:
                print(
                    "AWS auth: using IAM role / credential chain (BEDROCK_AUTH_MODE=auto)."
                )
                return True
        except Exception:
            pass
        raise ValueError(
            "No AWS credentials found. Either:\n"
            "  • Set AWS_ACCESS_KEY_ID + AWS_SECRET_ACCESS_KEY (and optionally BEDROCK_AUTH_MODE=keys), or\n"
            "  • Attach an IAM role and set BEDROCK_AUTH_MODE=role."
        )
