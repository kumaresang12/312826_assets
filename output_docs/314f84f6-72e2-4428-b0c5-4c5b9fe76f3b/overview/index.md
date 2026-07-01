# AI-driven software delivery automation — natural-language requirements to generated, built, and cloud-deployed applications Documentation

<!-- alpha8-narrative:overview -->
## Overview

This platform orchestrates persona-driven AI agents to transform natural-language product requirements into generated, built, and deployed cloud applications. At its core, the system runs a FastAPI service (`app.py`, `agent.py`) that delegates to LangGraph agents backed by AWS Bedrock Claude models, each agent embodying a declarative Markdown persona spec from `skills/agents`—architect, developer, tester, deployment_agent, and others. The architecture is a modular monolith with a pluggable cloud-provider abstraction, deployed as discrete per-agent microservices coordinated by Kubernetes manifests in `k8s`.

The end-to-end delivery flow passes through three core services: `BuilderService` packages generated code into Lambda artifacts, `DeployerService` manages multi-target cloud deployments to AWS Lambda and ECS Fargate with status checks and rollback support, and `GitLabPusher` publishes builds to external repositories. All three compose a shared cloud-provider abstraction in `services/cloud`, which exposes `CloudStorageProvider` and `CloudDeploymentProvider` interfaces with concrete AWS implementations for S3 storage, presigned URL distribution, and container orchestration. File-context ingestion from xlsx, docx, pdf, html, and markdown enriches the natural-language queries fed to the agents.

The tables and lists below catalogue the system's routes, services, personas, deployment manifests, and supporting assets—use them to navigate the codebase and understand which components handle each stage of the requirements-to-deployment pipeline.
<!-- /alpha8-narrative:overview -->
_Source: `https://github.com/Accenture-NEU/312826_assets.git` @ `0eac51edb128`_

**Purpose.** This system is a multi-agent AI orchestration platform that exposes a FastAPI service (root module `app.py`, `agent.py`) driving persona-based LangGraph agents backed by AWS Bedrock Claude LLMs to turn natural-language product requirements into generated, packaged, and deployed applications. The agent personas themselves are declarative Markdown prompt specs in `skills/agents` (architect, business_analyst, developer, tester, ux_expert, deployment_agent, etc.), and the end-to-end code-generation, packaging, and deployment workflow is delegated to the `services` layer — `BuilderService`, `DeployerService`, and `GitLabPusher` — which in turn composes the cloud-provider abstraction in `services/cloud` (the only internal fan-in hub, providing `CloudStorageProvider`/`CloudDeploymentProvider` interfaces with AWS S3, ECS Fargate, and Lambda implementations). Supporting assets include HTML templates (`templates`, `ui`), Kubernetes manifests per agent microservice (`k8s`), CI/CD workflow config (`.github/workflows`), Bruno API test collections (`api-collection`, `bruno`), and archived documentation-generation run outputs (`output_docs/*`).

**Architecture style.** modular monolith with a pluggable cloud-provider abstraction, deployed as per-agent microservices

**Primary domain.** AI-driven software delivery automation — natural-language requirements to generated, built, and cloud-deployed applications

## Key capabilities

- Persona-driven multi-agent query processing over AWS Bedrock Claude (architect, developer, tester, UX, scrum master, etc.)
- File-context ingestion from xlsx/docx/pdf/html/markdown for enriched queries
- Automated code generation and Lambda artifact packaging from product requirements (BuilderService)
- Multi-target cloud deployment lifecycle — deploy, status, rollback — to AWS Lambda and ECS Fargate (DeployerService, services/cloud)
- S3-backed build artifact storage with presigned URL distribution
- GitLab repository publishing of generated builds (GitLabPusher)
- Kubernetes-based per-agent microservice deployment topology with ingress routing
- Automated repository documentation pipeline producing multi-phase analysis artifacts

## Business capabilities

### `ai agent persona definitions for software development lifecycle roles`

- **agents** — This module is a catalog of agent persona specifications defined as Markdown prompt templates. Each file describes a distinct role — Architect, Business Analyst, Coding Agent, Deployment Agent, Developer, Scrum Master, Tester, UI Developer, and UX Expert — outlining its expertise, competencies, behavioral guidelines, and output formatting rules. Collectively, these documents define a suite of specialized AI agent personas that can be instantiated to cover the full software delivery lifecycle from business analysis and UX design through architecture, coding, testing, and deployment. The module is isolated in the dependency graph, functioning as a standalone configuration/prompt library rather than executable code.

### `ai agents platform deployment infrastructure (kubernetes manifests)`

- **k8s** — Provides Kubernetes deployment manifests for the ih-agents platform, defining the full cluster topology for six/nine agent microservices (architect, business-analyst, developer, scrum-master, tester, ui-developer, ux-expert, build-deploy, builder) in the `ih-agent` namespace. Encompasses ConfigMaps and Secrets for agent runtime configuration (AWS credentials, model parameters, skill paths), Deployments running the `reinvention-ai/ih-agents` container via uvicorn, ClusterIP Services exposing each agent on port 8000, an Ingress routing `/riai/agent/*` paths to the appropriate backend services, and a Kustomize overlay tying the resources together with the `app=riai-agents` label. This module is isolated in the dependency graph and represents deployment infrastructure rather than application code.

### `ai-driven application code generation and multi-cloud deployment automation`

- **services** — The `services` module provides high-level orchestration services that coordinate the application's code generation, deployment, and version-control workflows. `BuilderService` runs the end-to-end pipeline of turning natural language requirements into generated code, packaging Lambda artifacts, and storing outputs; `DeployerService` handles cloud deployment lifecycle (download artifacts, deploy to container services, status checks, rollbacks); and `GitLabPusher` publishes build artifacts to GitLab repositories. It composes cloud-provider abstractions from the `services/cloud` module to remain provider-agnostic across storage, packaging, and container deployment operations.

### `api client tooling / developer environment configuration`

- **Provides Bruno API client environment configuration for local development** — Provides Bruno API client environment configuration for local development. Contains the `Local` environment definition used by the Bruno API testing tool to supply environment-specific variables (such as base URLs and credentials) when executing API requests against a locally-running instance of the application. This module is isolated from the rest of the codebase and consumed only by the Bruno tooling.

### `api testing / developer tooling for an assessment and data-analysis query service`

- **bruno** — This module is a Bruno API client collection that provides a suite of manually-runnable HTTP request definitions for testing and exercising the project's API endpoints. It covers health checks, assessment step retrieval and execution (steps 1–3), custom queries, and enhanced query workflows including single-file, multi-file, sales analysis, customer analytics, and file upload variants. The collection is isolated (no code-level fan-in or fan-out) and serves as external developer/QA tooling rather than a runtime dependency, with `bruno.json` and `collection.bru` acting as collection configuration and a `README.md` providing usage documentation.

### `api testing/documentation collection for an ai-agent-based application generation, build, and deployment platform`

- **api-collection** — Bruno API collection defining HTTP request specifications for interacting with a backend service that generates, builds, deploys, and queries AI-agent-driven FastAPI applications. The collection covers build operations (generating apps from product requirements with optional architecture docs, listing builds, retrieving presigned S3 URLs), deployment lifecycle (deploy, status check, rollback), agent interactions (custom queries, agent-typed queries, advanced/architectural queries, file-upload queries), and service health/discovery endpoints (health check, list agents). This module is isolated in the dependency graph — it is standalone API tooling/documentation consumed externally by developers via the Bruno client, not imported by other code modules.

### `automated code analysis and documentation generation output`

- **ef2032b6-2b50-4b2d-86b8-ec6d1e49628f** — This module is an isolated output directory containing the complete set of generated documentation artifacts for a single repository analysis run (identified by UUID ef2032b6-2b50-4b2d-86b8-ec6d1e49628f). It aggregates the multi-phase pipeline output: run metadata (`00-run-summary`), consolidated results (`01-selected-result`), ingestion findings (`02-ingestion`), static code analysis (`03-static-analysis`), runtime behavior inference (`04-runtime-inference`), business semantics (`05-business-semantics`), the final functional specification (`06-documentation`), diagram generation notes (`07-diagrams`), and a critic/verification review (`08-critic`). As an isolated leaf artifact directory with no code dependencies, it serves purely as the persisted deliverable of an automated repository documentation pipeline.

### `automated software documentation generation / repository analysis pipeline output`

- **8aa3672f-6cb5-47d4-b649-36f876ac7c4c** — This module is an isolated output artifact directory containing the complete set of generated documentation deliverables for a single documentation-generation run (identified by UUID `8aa3672f-6cb5-47d4-b649-36f876ac7c4c`). It captures each stage of an automated repository-analysis pipeline as sequential markdown reports: run metadata (`00-run-summary.md`), the final selected functional specification (`01-selected-result.md`), repository ingestion profile (`02-ingestion.md`), static code analysis (`03-static-analysis.md`), runtime behavior inference (`04-runtime-inference.md`), business semantics mapping (`05-business-semantics.md`), the generated functional specification (`06-documentation.md`), and a critic/quality assurance report (`07-critic.md`). Together these files form an audit trail and deliverable bundle documenting a target web application's actors, business capabilities, workflows, business rules, and technical architecture.

### `ci/cd pipeline / devops automation`

- **workflows** — Defines the GitHub Actions CI/CD workflow for the repository, delegating to a reusable workflow (`Accenture-NEU/312826_ci-cd/.github/workflows/py-k8s-build-deploy.yml`) to build the Integration Hub Docker image, run tests, push the image to AWS ECR, and deploy the resulting artifact to an AWS EKS cluster. This module is isolated in the internal dependency graph — it is infrastructure configuration rather than application code — and serves as the entry point for automated build-and-deploy triggers.

### `cloud infrastructure / deployment orchestration`

- **cloud** — Provides a cloud provider abstraction layer with concrete AWS implementations for storage and container/function deployment. `base.py` defines the abstract interfaces (`CloudStorageProvider`, `CloudDeploymentProvider`) and shared data structures (`BuildArtifact`, `DeploymentResult`), while `aws.py` implements those interfaces for S3 storage, ECS Fargate container deployments, and Lambda function deployments — including auto-provisioning of ECR repositories, IAM roles, CloudWatch log groups, and Docker image builds. This module is consumed by the parent `services` module, which uses it to orchestrate cloud-backed workflows through a uniform provider interface.

### `multi-agent ai orchestration platform with cloud-based code generation and deployment automation`

- **Root module of a Multi-Agent AI System that exposes a FastAPI web service (`app** — Root module of a Multi-Agent AI System that exposes a FastAPI web service (`app.py`) orchestrating persona-driven LangGraph agents (`agent.py`) backed by AWS Bedrock Claude LLMs. It handles user query processing, file-context extraction (xlsx/docx/pdf/html/markdown), build generation from requirements, and deployment workflows to AWS Lambda/ECS with S3 storage and GitLab integration. Configuration is centralized in `config.py` loading from environment variables, and the whole system is packaged for containerized deployment via `Dockerfile` and `docker-compose.yml`, with an accompanying `IAM-policy.json` defining required AWS permissions.

### `multi-agent testing / developer tooling ui`

- **ui** — Provides the standalone frontend view layer for a multi-agent test console, delivering an HTML page with a sidebar for agent selection, a query input area, and a results display section. This module is isolated in the dependency graph (no fan-in or fan-out), serving purely as a static UI asset for testing and interacting with multiple agents.

### `repository governance / ci configuration`

- **.github** — Repository governance configuration directory containing GitHub-specific metadata. It houses the CODEOWNERS file which declares automatic reviewer assignments and code ownership rules, mapping file paths to responsible individuals or teams for pull request review routing. This module is isolated with no code-level dependencies on or from other modules in the repository.

### `web frontend / presentation layer`

- **templates** — Provides the HTML template assets used to render the web application's user-facing pages, specifically the main `index.html` file that serves as the homepage layout and entry point for the UI. This module is isolated in the dependency graph and is presumably consumed at runtime by a web framework's template rendering engine rather than through code imports.

## Where to next

- [API reference](../reference/index.md) — every HTTP endpoint with parameters, request/response schema, and a generated OpenAPI 3.1 spec.
- [Data model](../reference/data-model.md) — entities, relations, and a global ER diagram. Each entity links back to the routes that consume it.
- [Workflows](../workflows/index.md) — per-route Mermaid sequence diagrams with participant attribution and step-by-step call-edge audits.
- [Architecture diagram](architecture-diagram.md) — the system Mermaid and a module breakdown.
- [Codebase Guide](../guide/index.md) — every directory the ingestion agent treated as a unit, with its responsibility and public surface.
- [Quality](../quality/index.md) — observability into what the run captured (routes, entities, embeddings) and what it skipped.
