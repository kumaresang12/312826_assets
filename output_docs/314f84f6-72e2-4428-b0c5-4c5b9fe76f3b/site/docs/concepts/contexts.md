# AI-driven software delivery automation — natural-language requirements to generated, built, and cloud-deployed applications Documentation — Bounded contexts

A bounded context is a self-consistent area of the domain — its own language, its own rules, its own model boundaries. Modules within a context speak the same dialect; modules across contexts may use the same word for different concepts (e.g. `Customer` in Billing vs Support). Sourced from the business-semantics agent's domain rollup; descriptions are LLM-derived against the modules it groups.

## `ai agent persona definitions for software development lifecycle roles`

Modules participating in the 'ai agent persona definitions for software development lifecycle roles' domain.

**Modules in this context:**

- `skills/agents`

**Capabilities (1):**

- **agents** — This module is a catalog of agent persona specifications defined as Markdown prompt templates. Each file describes a distinct role — Architect, Business Analyst, Coding Agent, Deployment Agent, Developer, Scrum Master, Tester, UI Developer, and UX Expert — outlining its expertise, competencies, behavioral guidelines, and output formatting rules. Collectively, these documents define a suite of specialized AI agent personas that can be instantiated to cover the full software delivery lifecycle from business analysis and UX design through architecture, coding, testing, and deployment. The module is isolated in the dependency graph, functioning as a standalone configuration/prompt library rather than executable code.

## `ai agents platform deployment infrastructure (kubernetes manifests)`

Modules participating in the 'ai agents platform deployment infrastructure (kubernetes manifests)' domain.

**Modules in this context:**

- `k8s`

**Capabilities (1):**

- **k8s** — Provides Kubernetes deployment manifests for the ih-agents platform, defining the full cluster topology for six/nine agent microservices (architect, business-analyst, developer, scrum-master, tester, ui-developer, ux-expert, build-deploy, builder) in the `ih-agent` namespace. Encompasses ConfigMaps and Secrets for agent runtime configuration (AWS credentials, model parameters, skill paths), Deployments running the `reinvention-ai/ih-agents` container via uvicorn, ClusterIP Services exposing each agent on port 8000, an Ingress routing `/riai/agent/*` paths to the appropriate backend services, and a Kustomize overlay tying the resources together with the `app=riai-agents` label. This module is isolated in the dependency graph and represents deployment infrastructure rather than application code.

## `ai-driven application code generation and multi-cloud deployment automation`

Modules participating in the 'ai-driven application code generation and multi-cloud deployment automation' domain.

**Modules in this context:**

- `services`

**Capabilities (1):**

- **services** — The `services` module provides high-level orchestration services that coordinate the application's code generation, deployment, and version-control workflows. `BuilderService` runs the end-to-end pipeline of turning natural language requirements into generated code, packaging Lambda artifacts, and storing outputs; `DeployerService` handles cloud deployment lifecycle (download artifacts, deploy to container services, status checks, rollbacks); and `GitLabPusher` publishes build artifacts to GitLab repositories. It composes cloud-provider abstractions from the `services/cloud` module to remain provider-agnostic across storage, packaging, and container deployment operations.

## `api client tooling / developer environment configuration`

Modules participating in the 'api client tooling / developer environment configuration' domain.

**Modules in this context:**

- `bruno/environments`

**Capabilities (1):**

- **Provides Bruno API client environment configuration for local development** — Provides Bruno API client environment configuration for local development. Contains the `Local` environment definition used by the Bruno API testing tool to supply environment-specific variables (such as base URLs and credentials) when executing API requests against a locally-running instance of the application. This module is isolated from the rest of the codebase and consumed only by the Bruno tooling.

## `api testing / developer tooling for an assessment and data-analysis query service`

Modules participating in the 'api testing / developer tooling for an assessment and data-analysis query service' domain.

**Modules in this context:**

- `bruno`

**Capabilities (1):**

- **bruno** — This module is a Bruno API client collection that provides a suite of manually-runnable HTTP request definitions for testing and exercising the project's API endpoints. It covers health checks, assessment step retrieval and execution (steps 1–3), custom queries, and enhanced query workflows including single-file, multi-file, sales analysis, customer analytics, and file upload variants. The collection is isolated (no code-level fan-in or fan-out) and serves as external developer/QA tooling rather than a runtime dependency, with `bruno.json` and `collection.bru` acting as collection configuration and a `README.md` providing usage documentation.

## `api testing/documentation collection for an ai-agent-based application generation, build, and deployment platform`

Modules participating in the 'api testing/documentation collection for an ai-agent-based application generation, build, and deployment platform' domain.

**Modules in this context:**

- `api-collection`

**Capabilities (1):**

- **api-collection** — Bruno API collection defining HTTP request specifications for interacting with a backend service that generates, builds, deploys, and queries AI-agent-driven FastAPI applications. The collection covers build operations (generating apps from product requirements with optional architecture docs, listing builds, retrieving presigned S3 URLs), deployment lifecycle (deploy, status check, rollback), agent interactions (custom queries, agent-typed queries, advanced/architectural queries, file-upload queries), and service health/discovery endpoints (health check, list agents). This module is isolated in the dependency graph — it is standalone API tooling/documentation consumed externally by developers via the Bruno client, not imported by other code modules.

## `automated code analysis and documentation generation output`

Modules participating in the 'automated code analysis and documentation generation output' domain.

**Modules in this context:**

- `output_docs/ef2032b6-2b50-4b2d-86b8-ec6d1e49628f`

**Capabilities (1):**

- **ef2032b6-2b50-4b2d-86b8-ec6d1e49628f** — This module is an isolated output directory containing the complete set of generated documentation artifacts for a single repository analysis run (identified by UUID ef2032b6-2b50-4b2d-86b8-ec6d1e49628f). It aggregates the multi-phase pipeline output: run metadata (`00-run-summary`), consolidated results (`01-selected-result`), ingestion findings (`02-ingestion`), static code analysis (`03-static-analysis`), runtime behavior inference (`04-runtime-inference`), business semantics (`05-business-semantics`), the final functional specification (`06-documentation`), diagram generation notes (`07-diagrams`), and a critic/verification review (`08-critic`). As an isolated leaf artifact directory with no code dependencies, it serves purely as the persisted deliverable of an automated repository documentation pipeline.

## `automated software documentation generation / repository analysis pipeline output`

Modules participating in the 'automated software documentation generation / repository analysis pipeline output' domain.

**Modules in this context:**

- `output_docs/8aa3672f-6cb5-47d4-b649-36f876ac7c4c`

**Capabilities (1):**

- **8aa3672f-6cb5-47d4-b649-36f876ac7c4c** — This module is an isolated output artifact directory containing the complete set of generated documentation deliverables for a single documentation-generation run (identified by UUID `8aa3672f-6cb5-47d4-b649-36f876ac7c4c`). It captures each stage of an automated repository-analysis pipeline as sequential markdown reports: run metadata (`00-run-summary.md`), the final selected functional specification (`01-selected-result.md`), repository ingestion profile (`02-ingestion.md`), static code analysis (`03-static-analysis.md`), runtime behavior inference (`04-runtime-inference.md`), business semantics mapping (`05-business-semantics.md`), the generated functional specification (`06-documentation.md`), and a critic/quality assurance report (`07-critic.md`). Together these files form an audit trail and deliverable bundle documenting a target web application's actors, business capabilities, workflows, business rules, and technical architecture.

## `ci/cd pipeline / devops automation`

Modules participating in the 'ci/cd pipeline / devops automation' domain.

**Modules in this context:**

- `.github/workflows`

**Capabilities (1):**

- **workflows** — Defines the GitHub Actions CI/CD workflow for the repository, delegating to a reusable workflow (`Accenture-NEU/312826_ci-cd/.github/workflows/py-k8s-build-deploy.yml`) to build the Integration Hub Docker image, run tests, push the image to AWS ECR, and deploy the resulting artifact to an AWS EKS cluster. This module is isolated in the internal dependency graph — it is infrastructure configuration rather than application code — and serves as the entry point for automated build-and-deploy triggers.

## `cloud infrastructure / deployment orchestration`

Modules participating in the 'cloud infrastructure / deployment orchestration' domain.

**Modules in this context:**

- `services/cloud`

**Capabilities (1):**

- **cloud** — Provides a cloud provider abstraction layer with concrete AWS implementations for storage and container/function deployment. `base.py` defines the abstract interfaces (`CloudStorageProvider`, `CloudDeploymentProvider`) and shared data structures (`BuildArtifact`, `DeploymentResult`), while `aws.py` implements those interfaces for S3 storage, ECS Fargate container deployments, and Lambda function deployments — including auto-provisioning of ECR repositories, IAM roles, CloudWatch log groups, and Docker image builds. This module is consumed by the parent `services` module, which uses it to orchestrate cloud-backed workflows through a uniform provider interface.

## `multi-agent ai orchestration platform with cloud-based code generation and deployment automation`

Modules participating in the 'multi-agent ai orchestration platform with cloud-based code generation and deployment automation' domain.

**Modules in this context:**

- `.`

**Capabilities (1):**

- **Root module of a Multi-Agent AI System that exposes a FastAPI web service (`app** — Root module of a Multi-Agent AI System that exposes a FastAPI web service (`app.py`) orchestrating persona-driven LangGraph agents (`agent.py`) backed by AWS Bedrock Claude LLMs. It handles user query processing, file-context extraction (xlsx/docx/pdf/html/markdown), build generation from requirements, and deployment workflows to AWS Lambda/ECS with S3 storage and GitLab integration. Configuration is centralized in `config.py` loading from environment variables, and the whole system is packaged for containerized deployment via `Dockerfile` and `docker-compose.yml`, with an accompanying `IAM-policy.json` defining required AWS permissions.

## `multi-agent testing / developer tooling ui`

Modules participating in the 'multi-agent testing / developer tooling ui' domain.

**Modules in this context:**

- `ui`

**Capabilities (1):**

- **ui** — Provides the standalone frontend view layer for a multi-agent test console, delivering an HTML page with a sidebar for agent selection, a query input area, and a results display section. This module is isolated in the dependency graph (no fan-in or fan-out), serving purely as a static UI asset for testing and interacting with multiple agents.

## `repository governance / ci configuration`

Modules participating in the 'repository governance / ci configuration' domain.

**Modules in this context:**

- `.github`

**Capabilities (1):**

- **.github** — Repository governance configuration directory containing GitHub-specific metadata. It houses the CODEOWNERS file which declares automatic reviewer assignments and code ownership rules, mapping file paths to responsible individuals or teams for pull request review routing. This module is isolated with no code-level dependencies on or from other modules in the repository.

## `web frontend / presentation layer`

Modules participating in the 'web frontend / presentation layer' domain.

**Modules in this context:**

- `templates`

**Capabilities (1):**

- **templates** — Provides the HTML template assets used to render the web application's user-facing pages, specifically the main `index.html` file that serves as the homepage layout and entry point for the UI. This module is isolated in the dependency graph and is presumably consumed at runtime by a web framework's template rendering engine rather than through code imports.
