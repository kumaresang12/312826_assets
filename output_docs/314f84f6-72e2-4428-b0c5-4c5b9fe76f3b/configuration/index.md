# Configuration — code-analyser-repo-cgdxua87

<!-- alpha8-narrative:overview -->
## Overview

This application relies on environment variables to configure its runtime behavior, with 34 settings exposed across the codebase. The configuration model centers on AWS integration and agent functionality, evidenced by variables like `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, and `AWS_REGION` for cloud service authentication, alongside `AGENT_TYPE` and `AGENT_SKILLS_PATH` that control agent behavior and capabilities. The `BEDROCK_CONNECT_TIMEOUT` variable suggests integration with AWS Bedrock services for AI workloads.

No feature flags or CLI options are detected in the current implementation, indicating the system is configured entirely through environment variables at startup. This approach suits containerized deployments where environment injection is straightforward, though it means configuration changes require process restarts rather than runtime toggles.

The tables below enumerate all 34 environment variables detected in the repository, showing where each is referenced and how it shapes application behavior. Review these settings to understand the full configuration surface before deployment or integration work.
<!-- /alpha8-narrative:overview -->
What this service can be configured with — env vars (typed where a settings class declares them), feature flags, and CLI arguments.

## Pages

- [Environment](./environment.md) — **34 env vars** across **1 settings class(es)**
- [Feature flags](./feature-flags.md) — **0** flag(s)
- [CLI](./cli.md) — **0** flag(s)

## What each page is for

- **Environment** is the *typed* counterpart to `operations/environments.md`: settings-class fields with type / default / required / secret flags, joined with the env-call citations and any `.env.example` documented values.
- **Feature flags** lists every flag the codebase asks about, grouped by provider (LaunchDarkly / split.io / unleash / internal / env-gated). Each row carries every call site.
- **CLI** enumerates every command-line option and argument the service exposes, grouped by the owning command.

