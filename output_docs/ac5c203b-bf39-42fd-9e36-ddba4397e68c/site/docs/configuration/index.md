# Configuration — code-analyser-repo-fz2kk5sj

<!-- alpha8-narrative:overview -->
## Overview

This application configures itself entirely through environment variables, with 34 distinct settings detected across the codebase. No CLI flags or feature flag providers are present, indicating a deployment model that relies on container orchestration or process managers to inject configuration at runtime.

Key environment variables include `AGENT_SKILLS_PATH` and `AGENT_TYPE`, which appear to control the behavior and capabilities of an agent-based system, alongside AWS credential and regional settings like `AWS_ACCESS_KEY_ID`, `AWS_REGION`, and `AWS_SECRET_ACCESS_KEY`. The presence of `BEDROCK_CONNECT_TIMEOUT` suggests integration with AWS Bedrock services, likely for LLM or AI workloads. This configuration pattern is typical for cloud-native applications where secrets and deployment-specific values are managed externally.

The tables below enumerate all detected environment variables and their locations in the source. Review these to understand required versus optional settings, establish local development environments, or audit production configuration completeness.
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

