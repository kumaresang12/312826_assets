# AI-driven software delivery automation — natural-language requirements to generated, built, and cloud-deployed applications Documentation — Modules

<!-- alpha8-narrative:overview -->
## Overview

This page maps the fourteen modules that compose the Multi-Agent AI System, showing how responsibility is distributed across the codebase. The root module exposes a FastAPI service in `app.py` that orchestrates persona-driven agents through LangGraph, while `services/cloud` provides the cloud provider abstraction layer with concrete AWS implementations for storage and container deployment. The `k8s` directory holds Kubernetes manifests defining the full cluster topology for the agent platform, and two API client collections (`api-collection` and `bruno`) supply request specifications for testing the backend's generation and build capabilities.

The `services/cloud` module stands out with a fan-in of one, indicating it is imported by another module and serves as a shared dependency. All other top-level directories have zero fan-in, suggesting they operate as leaf modules or entrypoints rather than library code. Repository governance lives in `.github`, including CODEOWNERS and a workflow definition that delegates CI/CD to a reusable external workflow.

Use the table below to explore each module's public surface, understand which other modules it collaborates with, and trace import relationships across the system.
<!-- /alpha8-narrative:overview -->
14 module(s) detected by the ingestion agent. Each row links to a per-module page with its responsibility, public surface, collaborators, and the files inside it.

| Module | Responsibility | Files | Domain hint |
|---|---|---|---|
| [.](root.md) | Root module of a Multi-Agent AI System that exposes a FastAPI web service (`app.py`) orchestrating persona-driven Lan… | 0 | `Multi-agent AI orchestration platform with cloud-based code generation and deployment automation` |
| [.github](github.md) | Repository governance configuration directory containing GitHub-specific metadata. It houses the CODEOWNERS file whic… | 1 | `repository governance / CI configuration` |
| [.github/workflows](github__workflows.md) | Defines the GitHub Actions CI/CD workflow for the repository, delegating to a reusable workflow (`Accenture-NEU/31282… | 1 | `CI/CD pipeline / DevOps automation` |
| [api-collection](api__collection.md) | Bruno API collection defining HTTP request specifications for interacting with a backend service that generates, buil… | 14 | `API testing/documentation collection for an AI-agent-based application generation, build, and deployment platform` |
| [bruno](bruno.md) | This module is a Bruno API client collection that provides a suite of manually-runnable HTTP request definitions for… | 25 | `API testing / developer tooling for an assessment and data-analysis query service` |
| [bruno/environments](bruno__environments.md) | Provides Bruno API client environment configuration for local development. Contains the `Local` environment definitio… | 1 | `API client tooling / developer environment configuration` |
| [k8s](k8s.md) | Provides Kubernetes deployment manifests for the ih-agents platform, defining the full cluster topology for six/nine… | 6 | `AI agents platform deployment infrastructure (Kubernetes manifests)` |
| [output_docs/8aa3672f-6cb5-47d4-b649-36f876ac7c4c](output_docs__8aa3672f__6cb5__47d4__b649__36f876ac7c4c.md) | This module is an isolated output artifact directory containing the complete set of generated documentation deliverab… | 8 | `Automated software documentation generation / repository analysis pipeline output` |
| [output_docs/ef2032b6-2b50-4b2d-86b8-ec6d1e49628f](output_docs__ef2032b6__2b50__4b2d__86b8__ec6d1e49628f.md) | This module is an isolated output directory containing the complete set of generated documentation artifacts for a si… | 9 | `Automated code analysis and documentation generation output` |
| [services](services.md) | The `services` module provides high-level orchestration services that coordinate the application's code generation, d… | 4 | `AI-driven application code generation and multi-cloud deployment automation` |
| [services/cloud](services__cloud.md) | Provides a cloud provider abstraction layer with concrete AWS implementations for storage and container/function depl… | 3 | `Cloud infrastructure / deployment orchestration` |
| [skills/agents](skills__agents.md) | This module is a catalog of agent persona specifications defined as Markdown prompt templates. Each file describes a… | 9 | `AI agent persona definitions for software development lifecycle roles` |
| [templates](templates.md) | Provides the HTML template assets used to render the web application's user-facing pages, specifically the main `inde… | 1 | `web frontend / presentation layer` |
| [ui](ui.md) | Provides the standalone frontend view layer for a multi-agent test console, delivering an HTML page with a sidebar fo… | 1 | `Multi-agent testing / developer tooling UI` |
