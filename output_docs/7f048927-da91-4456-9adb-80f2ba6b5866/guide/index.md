# AI-driven software development lifecycle automation: multi-agent code generation, packaging, and AWS cloud deployment Documentation — Modules

<!-- alpha8-narrative:overview -->
## Overview

This page walks through the fourteen modules that make up the multi-agent AI system, highlighting each module's responsibilities, public interfaces, and dependencies. The codebase is structured around a FastAPI root that orchestrates interactions with AWS Bedrock, complemented by infrastructure-as-code in `k8s` and testing artifacts in the `bruno` and `api-collection` directories.

The `services/cloud` module stands out as the only module with inbound dependencies from other parts of the system, providing reusable abstractions for cloud storage and deployment across multiple providers. Meanwhile, the `k8s` directory packages six distinct agent microservices—architect, builder, code-reviewer, devops, qa-tester, and ui-designer—into Kubernetes manifests that define the platform's deployment topology. The Bruno collections in both `bruno` and `api-collection` offer executable HTTP request specifications for manual testing and API documentation.

The tables below detail each module's directory, its fan-in count, and a full description of what it owns. Use this to orient yourself on which module handles which concerns, and where to look when tracing cross-module calls.
<!-- /alpha8-narrative:overview -->
14 module(s) detected by the ingestion agent. Each row links to a per-module page with its responsibility, public surface, collaborators, and the files inside it.

| Module | Responsibility | Files | Domain hint |
|---|---|---|---|
| [.](root.md) | This is the root module of a multi-agent AI system that exposes a FastAPI-based REST API for interacting with AWS Bed… | 0 | `Multi-agent AI orchestration platform for code generation and AWS cloud deployment automation` |
| [.github](github.md) | Holds GitHub-specific repository configuration, currently containing a CODEOWNERS file that defines review and approv… | 1 | `repository governance / GitHub configuration` |
| [.github/workflows](github__workflows.md) | Defines the GitHub Actions CI/CD workflow for the Integration Hub application, delegating to a reusable upstream work… | 1 | `CI/CD automation and cloud deployment infrastructure` |
| [api-collection](api__collection.md) | This module is a Bruno API collection that documents and provides executable HTTP request specifications for the plat… | 14 | `API testing/documentation collection for an AI-agent-driven application build, deployment, and query platform` |
| [bruno](bruno.md) | This module is a Bruno API client collection that provides HTTP request definitions for manually testing and document… | 25 | `API testing / assessment & analytics query workflows` |
| [bruno/environments](bruno__environments.md) | Provides Bruno environment configuration for local API testing/development. Contains the `Local.bru` file defining en… | 1 | `API testing / developer tooling configuration` |
| [k8s](k8s.md) | Provides the Kubernetes deployment manifests for the `riai-agents` platform, packaging six agent microservices (archi… | 6 | `Kubernetes deployment / DevOps infrastructure for an AI agent microservices platform (SDLC role agents)` |
| [output_docs/8aa3672f-6cb5-47d4-b649-36f876ac7c4c](output_docs__8aa3672f__6cb5__47d4__b649__36f876ac7c4c.md) | This module is an isolated documentation output directory containing the artifacts of a single documentation generati… | 8 | `Automated code documentation / repository analysis output (subject repo domain: market data processing pipeline)` |
| [output_docs/ef2032b6-2b50-4b2d-86b8-ec6d1e49628f](output_docs__ef2032b6__2b50__4b2d__86b8__ec6d1e49628f.md) | This module is a generated output documentation bundle for a single analysis run (ID `ef2032b6-2b50-4b2d-86b8-ec6d1e4… | 9 | `Automated code analysis / documentation generation pipeline output` |
| [services](services.md) | Orchestrates the end-to-end lifecycle of LLM-generated web applications: `BuilderService` validates and sanitizes nat… | 4 | `AI-driven application generation, packaging, and deployment automation` |
| [services/cloud](services__cloud.md) | Provides cloud provider abstractions and concrete implementations for storage and deployment operations. The `base` m… | 3 | `Cloud infrastructure provisioning and application deployment (storage + container/serverless)` |
| [skills/agents](skills__agents.md) | Houses a collection of agent persona specification documents (Markdown prompt templates) that define distinct AI agen… | 9 | `AI agent persona definitions for software development lifecycle automation` |
| [templates](templates.md) | Holds the HTML view templates for the web application, currently containing `index.html` which defines the structure… | 1 | `Web frontend / presentation layer` |
| [ui](ui.md) | Provides the static HTML frontend for a Multi-Agent Test Console, rendering the UI through which users select agents,… | 1 | `Multi-agent system user interface / test console` |
