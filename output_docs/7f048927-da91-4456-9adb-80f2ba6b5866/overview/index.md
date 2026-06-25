# AI-driven software development lifecycle automation: multi-agent code generation, packaging, and AWS cloud deployment Documentation

<!-- alpha8-narrative:overview -->
## Overview

This platform orchestrates multi-agent AI workflows to automate the full software delivery lifecycle, from natural-language requirements to running cloud deployments. Built as a FastAPI application, the system exposes a REST API that routes user queries through specialized AWS Bedrock agents representing SDLC personas—architect, business analyst, developer, tester, scrum master, and UI/UX roles—each defined by prompt templates in the `skills/agents` directory. Under the hood, the runtime is structured as a modular monolith: a composition layer (`services`) delegates build, deployment, and repository sync tasks to a shared cloud abstraction (`services/cloud`) that implements `CloudStorageProvider` and `CloudDeploymentProvider` interfaces with concrete AWS bindings for S3, ECS Fargate, and Lambda.

The deployment topology splits this monolith into per-agent microservices via Kubernetes manifests in the `k8s` overlay, with an nginx ingress fanning requests to the appropriate agent container. GitHub Actions workflows in `.github/workflows` handle the ECR image build and EKS deployment pipeline, while Bruno collections (`api-collection`, `bruno`) provide structured API tests for the query and deployment endpoints.

The tables and visualizations below map the codebase's module dependencies, route handlers, configuration surfaces, and Kubernetes resources, giving you a complete view of how conversations flow into generated artifacts and live AWS infrastructure.
<!-- /alpha8-narrative:overview -->
_Source: `https://github.com/Accenture-NEU/312826_assets.git` @ `0eac51edb128`_

**Purpose.** This system is a multi-agent AI orchestration platform that exposes a FastAPI REST API (root module) for interacting with AWS Bedrock-powered conversational agents organized around software-development-lifecycle personas (architect, business analyst, developer, scrum master, tester, UI developer, UX expert) defined as prompt templates in `skills/agents`. End users submit natural-language queries or build requests; the platform routes them through LangGraph-based agents (`agent.py`) and, for code-generation flows, hands off to the `services` layer. `services` is the composition/orchestration spine (top fan-out): `BuilderService` generates and packages applications, `DeployerService` ships them, and `GitLabPusher` syncs artifacts — all built on top of `services/cloud` (the most depended-on internal module, top fan-in), which abstracts storage and deployment behind `CloudStorageProvider`/`CloudDeploymentProvider` interfaces with concrete AWS implementations (S3, ECS Fargate, Lambda). Surrounding the runtime are non-code support modules: Kubernetes manifests in `k8s` deploying each agent as its own microservice behind an nginx ingress, GitHub Actions workflows for ECR/EKS CI/CD, Bruno API collections (`api-collection`, `bruno`) for testing, HTML frontends (`templates`, `ui`), and `output_docs/*` artifact bundles from documentation runs.

**Architecture style.** modular monolith with a microservices deployment topology — a single FastAPI codebase (root → `services` → `services/cloud`) packaged and deployed as per-agent Kubernetes microservices via the `k8s` overlay

**Primary domain.** AI-driven software development lifecycle automation: multi-agent code generation, packaging, and AWS cloud deployment

## Key capabilities

- Multi-persona AI agent query processing (SDLC roles: architect, BA, developer, tester, scrum master, UI/UX) via AWS Bedrock and LangGraph
- Natural-language-driven application code generation and artifact packaging (ZIP/Lambda/Docker)
- Automated deployment to AWS (S3 storage, ECS Fargate containers, Lambda serverless) with status tracking and rollback
- GitLab repository synchronization of generated build outputs
- Multi-format file ingestion (xlsx, docx, pdf, csv, html, markdown) for context-enriched queries
- Kubernetes-based per-agent microservice deployment with ingress path routing
- CI/CD pipeline integration (GitHub Actions → ECR → EKS) and API testing collections (Bruno)

## Business capabilities

### `ai agent persona definitions for software development lifecycle automation`

- **agents** — Houses a collection of agent persona specification documents (Markdown prompt templates) that define distinct AI agent roles for a software-development lifecycle workflow. Each file configures the persona, expertise, behavioral guidelines, and output format for a specialized agent — covering architecture, business analysis, coding, deployment, development review, scrum facilitation, testing, UI development, and UX design. The module is isolated in the dependency graph and serves purely as a library of prompt/persona definitions consumable by an agent orchestration layer.

### `ai-driven application generation, packaging, and deployment automation`

- **services** — Orchestrates the end-to-end lifecycle of LLM-generated web applications: `BuilderService` validates and sanitizes natural-language build requests, invokes an agent to generate code, packages artifacts (ZIP/Lambda), and persists them via cloud storage and optionally GitLab; `DeployerService` retrieves those artifacts and handles container deployment, status checks, and rollback; `GitLabPusher` syncs build outputs to GitLab repositories. The module composes storage abstractions from `services/cloud` (e.g., S3-backed clients) to provide upload/download primitives needed by both build and deploy flows.

### `api testing / assessment & analytics query workflows`

- **bruno** — This module is a Bruno API client collection that provides HTTP request definitions for manually testing and documenting the project's API endpoints. It is an isolated, standalone testing artifact (not imported by any code module) covering health checks, assessment workflow steps (Get Assessment Steps, Execute Step 1/2/3), custom queries, and a series of enhanced query scenarios including single/multiple file uploads, sales analysis, and customer analytics. The directory also contains Bruno workspace configuration (`bruno.json`, `collection.bru`) and a `README.md` documenting usage.

### `api testing / developer tooling configuration`

- **Provides Bruno environment configuration for local API testing/development** — Provides Bruno environment configuration for local API testing/development. Contains the `Local.bru` file defining environment-specific variables consumed by Bruno when executing requests against a local setup. This module is isolated with no inter-module dependencies.

### `api testing/documentation collection for an ai-agent-driven application build, deployment, and query platform`

- **api-collection** — This module is a Bruno API collection that documents and provides executable HTTP request specifications for the platform's REST API. It covers endpoints across several functional areas: build generation (`/build/generate-app`, `/api/build/with-architecture-docs`, `/api/builds`, presigned URL retrieval), deployment lifecycle (deploy, status check, rollback), agent interaction (list agents, query variants with agent type, advanced options, file upload, and custom queries), and a basic health check. It serves as both API documentation and a manual testing harness, with `bruno.json` providing the collection-level configuration. The module is isolated in the dependency graph — it produces no code consumed by other modules but mirrors the public HTTP surface of the backend.

### `automated code analysis / documentation generation pipeline output`

- **ef2032b6-2b50-4b2d-86b8-ec6d1e49628f** — This module is a generated output documentation bundle for a single analysis run (ID `ef2032b6-2b50-4b2d-86b8-ec6d1e49628f`), containing the full pipeline of artifacts produced by a repository inspection workflow. It aggregates run metadata, ingestion results (tech stack, module map, bounded contexts), static analysis (symbol/dependency graphs, API catalog, architecture patterns), runtime inference (sequence flows, state transitions, workflows), business semantics (capabilities, actors, business rules), a functional specification, diagram placeholders, and a critic/QA report. The module is isolated in the dependency graph — it is a terminal output artifact rather than executable code, intended for human consumption as the final deliverable of an automated codebase documentation pipeline.

### `automated code documentation / repository analysis output (subject repo domain: market data processing pipeline)`

- **8aa3672f-6cb5-47d4-b649-36f876ac7c4c** — This module is an isolated documentation output directory containing the artifacts of a single documentation generation run (run ID `8aa3672f-6cb5-47d4-b649-36f876ac7c4c`) for a market data processing pipeline repository. It aggregates the sequential outputs of a multi-stage analysis pipeline: run metadata (`00-run-summary`), the consolidated functional specification (`01-selected-result`), repository ingestion profile (`02-ingestion`), static analysis findings (`03-static-analysis`), runtime behavior inference (`04-runtime-inference`), business semantics interpretation (`05-business-semantics`), final documentation report (`06-documentation`), and a critic/QA verification report (`07-critic`). It has no code dependencies and serves as a terminal artifact bundle for human consumption.

### `ci/cd automation and cloud deployment infrastructure`

- **workflows** — Defines the GitHub Actions CI/CD workflow for the Integration Hub application, delegating to a reusable upstream workflow (`py-k8s-build-deploy.yml`) to build Docker images, run tests, push to AWS ECR, and deploy to AWS EKS. This module is isolated within the repository (no internal fan-in/fan-out) and acts as the pipeline entry point invoked by GitHub on repository events.

### `cloud infrastructure provisioning and application deployment (storage + container/serverless)`

- **cloud** — Provides cloud provider abstractions and concrete implementations for storage and deployment operations. The `base` module defines abstract interfaces (`CloudStorageProvider`, `CloudDeploymentProvider`) and result dataclasses (`BuildArtifact`, `DeploymentResult`), while `aws` supplies AWS-specific implementations for S3 storage, ECS Fargate container deployment, and Lambda serverless deployment — handling resource provisioning (ECR, IAM, CloudWatch), Docker image build/push, and FastAPI Lambda packaging. Consumed by the top-level `services` module to expose unified cloud capabilities to the rest of the application.

### `kubernetes deployment / devops infrastructure for an ai agent microservices platform (sdlc role agents)`

- **k8s** — Provides the Kubernetes deployment manifests for the `riai-agents` platform, packaging six agent microservices (architect, business-analyst, developer, scrum-master, tester, ui-developer) into a complete deployable bundle. Defines their Deployments running uvicorn workers, ClusterIP Services on port 8000, an nginx Ingress that path-routes external traffic to each agent, ConfigMaps for build/deploy and runtime settings (AWS, model parameters, endpoints), Secrets for credentials (AWS, GitLab PAT, agent env), and a Kustomize overlay (`kustomization.yaml`) that aggregates these resources under the common label `app: riai-agents`. The module is isolated in the dependency graph — it is infrastructure-as-config consumed by the cluster, not by other code modules.

### `multi-agent ai orchestration platform for code generation and aws cloud deployment automation`

- **.** — This is the root module of a multi-agent AI system that exposes a FastAPI-based REST API for interacting with AWS Bedrock-powered conversational agents. It orchestrates query processing across different AI personas (via `agent.py` using LangGraph state machines), builds application code from requirements, and deploys generated builds to AWS infrastructure (Lambda/ECS) with optional GitLab integration. The module bundles deployment artifacts (Dockerfile, docker-compose.yml, IAM-policy.json, requirements.txt) for containerized execution on port 8000, and centralizes environment-driven configuration via `config.py`. It depends on a `services` package (builder, deployer, cloud.aws, gitlab_pusher) for build/deploy workflows and supports multi-format file ingestion (xlsx, docx, pdf, csv, html, markdown).

### `multi-agent system user interface / test console`

- **ui** — Provides the static HTML frontend for a Multi-Agent Test Console, rendering the UI through which users select agents, submit queries, and view results from the multi-agent system. This module is isolated in the dependency graph, serving as a standalone presentation layer with no direct code-level imports to or from other modules.

### `repository governance / github configuration`

- **.github** — Holds GitHub-specific repository configuration, currently containing a CODEOWNERS file that defines review and approval ownership rules mapping paths in the repository to responsible individuals or teams. This module is isolated with no code-level dependencies; it influences GitHub's pull request review workflow rather than runtime behavior.

### `web frontend / presentation layer`

- **templates** — Holds the HTML view templates for the web application, currently containing `index.html` which defines the structure and layout of the main landing/entry page rendered to users. The module is isolated in the dependency graph, meaning it is not directly imported by other Python modules but is presumably loaded at runtime by a web framework's template engine.

## Where to next

- [API reference](../reference/index.md) — every HTTP endpoint with parameters, request/response schema, and a generated OpenAPI 3.1 spec.
- [Data model](../reference/data-model.md) — entities, relations, and a global ER diagram. Each entity links back to the routes that consume it.
- [Workflows](../workflows/index.md) — per-route Mermaid sequence diagrams with participant attribution and step-by-step call-edge audits.
- [Architecture diagram](architecture-diagram.md) — the system Mermaid and a module breakdown.
- [Codebase Guide](../guide/index.md) — every directory the ingestion agent treated as a unit, with its responsibility and public surface.
- [Quality](../quality/index.md) — observability into what the run captured (routes, entities, embeddings) and what it skipped.
