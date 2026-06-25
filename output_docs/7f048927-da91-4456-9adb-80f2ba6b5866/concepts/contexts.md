# AI-driven software development lifecycle automation: multi-agent code generation, packaging, and AWS cloud deployment Documentation — Bounded contexts

A bounded context is a self-consistent area of the domain — its own language, its own rules, its own model boundaries. Modules within a context speak the same dialect; modules across contexts may use the same word for different concepts (e.g. `Customer` in Billing vs Support). Sourced from the business-semantics agent's domain rollup; descriptions are LLM-derived against the modules it groups.

## `ai agent persona definitions for software development lifecycle automation`

Modules participating in the 'ai agent persona definitions for software development lifecycle automation' domain.

**Modules in this context:**

- `skills/agents`

**Capabilities (1):**

- **agents** — Houses a collection of agent persona specification documents (Markdown prompt templates) that define distinct AI agent roles for a software-development lifecycle workflow. Each file configures the persona, expertise, behavioral guidelines, and output format for a specialized agent — covering architecture, business analysis, coding, deployment, development review, scrum facilitation, testing, UI development, and UX design. The module is isolated in the dependency graph and serves purely as a library of prompt/persona definitions consumable by an agent orchestration layer.

## `ai-driven application generation, packaging, and deployment automation`

Modules participating in the 'ai-driven application generation, packaging, and deployment automation' domain.

**Modules in this context:**

- `services`

**Capabilities (1):**

- **services** — Orchestrates the end-to-end lifecycle of LLM-generated web applications: `BuilderService` validates and sanitizes natural-language build requests, invokes an agent to generate code, packages artifacts (ZIP/Lambda), and persists them via cloud storage and optionally GitLab; `DeployerService` retrieves those artifacts and handles container deployment, status checks, and rollback; `GitLabPusher` syncs build outputs to GitLab repositories. The module composes storage abstractions from `services/cloud` (e.g., S3-backed clients) to provide upload/download primitives needed by both build and deploy flows.

## `api testing / assessment & analytics query workflows`

Modules participating in the 'api testing / assessment & analytics query workflows' domain.

**Modules in this context:**

- `bruno`

**Capabilities (1):**

- **bruno** — This module is a Bruno API client collection that provides HTTP request definitions for manually testing and documenting the project's API endpoints. It is an isolated, standalone testing artifact (not imported by any code module) covering health checks, assessment workflow steps (Get Assessment Steps, Execute Step 1/2/3), custom queries, and a series of enhanced query scenarios including single/multiple file uploads, sales analysis, and customer analytics. The directory also contains Bruno workspace configuration (`bruno.json`, `collection.bru`) and a `README.md` documenting usage.

## `api testing / developer tooling configuration`

Modules participating in the 'api testing / developer tooling configuration' domain.

**Modules in this context:**

- `bruno/environments`

**Capabilities (1):**

- **Provides Bruno environment configuration for local API testing/development** — Provides Bruno environment configuration for local API testing/development. Contains the `Local.bru` file defining environment-specific variables consumed by Bruno when executing requests against a local setup. This module is isolated with no inter-module dependencies.

## `api testing/documentation collection for an ai-agent-driven application build, deployment, and query platform`

Modules participating in the 'api testing/documentation collection for an ai-agent-driven application build, deployment, and query platform' domain.

**Modules in this context:**

- `api-collection`

**Capabilities (1):**

- **api-collection** — This module is a Bruno API collection that documents and provides executable HTTP request specifications for the platform's REST API. It covers endpoints across several functional areas: build generation (`/build/generate-app`, `/api/build/with-architecture-docs`, `/api/builds`, presigned URL retrieval), deployment lifecycle (deploy, status check, rollback), agent interaction (list agents, query variants with agent type, advanced options, file upload, and custom queries), and a basic health check. It serves as both API documentation and a manual testing harness, with `bruno.json` providing the collection-level configuration. The module is isolated in the dependency graph — it produces no code consumed by other modules but mirrors the public HTTP surface of the backend.

## `automated code analysis / documentation generation pipeline output`

Modules participating in the 'automated code analysis / documentation generation pipeline output' domain.

**Modules in this context:**

- `output_docs/ef2032b6-2b50-4b2d-86b8-ec6d1e49628f`

**Capabilities (1):**

- **ef2032b6-2b50-4b2d-86b8-ec6d1e49628f** — This module is a generated output documentation bundle for a single analysis run (ID `ef2032b6-2b50-4b2d-86b8-ec6d1e49628f`), containing the full pipeline of artifacts produced by a repository inspection workflow. It aggregates run metadata, ingestion results (tech stack, module map, bounded contexts), static analysis (symbol/dependency graphs, API catalog, architecture patterns), runtime inference (sequence flows, state transitions, workflows), business semantics (capabilities, actors, business rules), a functional specification, diagram placeholders, and a critic/QA report. The module is isolated in the dependency graph — it is a terminal output artifact rather than executable code, intended for human consumption as the final deliverable of an automated codebase documentation pipeline.

## `automated code documentation / repository analysis output (subject repo domain: market data processing pipeline)`

Modules participating in the 'automated code documentation / repository analysis output (subject repo domain: market data processing pipeline)' domain.

**Modules in this context:**

- `output_docs/8aa3672f-6cb5-47d4-b649-36f876ac7c4c`

**Capabilities (1):**

- **8aa3672f-6cb5-47d4-b649-36f876ac7c4c** — This module is an isolated documentation output directory containing the artifacts of a single documentation generation run (run ID `8aa3672f-6cb5-47d4-b649-36f876ac7c4c`) for a market data processing pipeline repository. It aggregates the sequential outputs of a multi-stage analysis pipeline: run metadata (`00-run-summary`), the consolidated functional specification (`01-selected-result`), repository ingestion profile (`02-ingestion`), static analysis findings (`03-static-analysis`), runtime behavior inference (`04-runtime-inference`), business semantics interpretation (`05-business-semantics`), final documentation report (`06-documentation`), and a critic/QA verification report (`07-critic`). It has no code dependencies and serves as a terminal artifact bundle for human consumption.

## `ci/cd automation and cloud deployment infrastructure`

Modules participating in the 'ci/cd automation and cloud deployment infrastructure' domain.

**Modules in this context:**

- `.github/workflows`

**Capabilities (1):**

- **workflows** — Defines the GitHub Actions CI/CD workflow for the Integration Hub application, delegating to a reusable upstream workflow (`py-k8s-build-deploy.yml`) to build Docker images, run tests, push to AWS ECR, and deploy to AWS EKS. This module is isolated within the repository (no internal fan-in/fan-out) and acts as the pipeline entry point invoked by GitHub on repository events.

## `cloud infrastructure provisioning and application deployment (storage + container/serverless)`

Modules participating in the 'cloud infrastructure provisioning and application deployment (storage + container/serverless)' domain.

**Modules in this context:**

- `services/cloud`

**Capabilities (1):**

- **cloud** — Provides cloud provider abstractions and concrete implementations for storage and deployment operations. The `base` module defines abstract interfaces (`CloudStorageProvider`, `CloudDeploymentProvider`) and result dataclasses (`BuildArtifact`, `DeploymentResult`), while `aws` supplies AWS-specific implementations for S3 storage, ECS Fargate container deployment, and Lambda serverless deployment — handling resource provisioning (ECR, IAM, CloudWatch), Docker image build/push, and FastAPI Lambda packaging. Consumed by the top-level `services` module to expose unified cloud capabilities to the rest of the application.

## `kubernetes deployment / devops infrastructure for an ai agent microservices platform (sdlc role agents)`

Modules participating in the 'kubernetes deployment / devops infrastructure for an ai agent microservices platform (sdlc role agents)' domain.

**Modules in this context:**

- `k8s`

**Capabilities (1):**

- **k8s** — Provides the Kubernetes deployment manifests for the `riai-agents` platform, packaging six agent microservices (architect, business-analyst, developer, scrum-master, tester, ui-developer) into a complete deployable bundle. Defines their Deployments running uvicorn workers, ClusterIP Services on port 8000, an nginx Ingress that path-routes external traffic to each agent, ConfigMaps for build/deploy and runtime settings (AWS, model parameters, endpoints), Secrets for credentials (AWS, GitLab PAT, agent env), and a Kustomize overlay (`kustomization.yaml`) that aggregates these resources under the common label `app: riai-agents`. The module is isolated in the dependency graph — it is infrastructure-as-config consumed by the cluster, not by other code modules.

## `multi-agent ai orchestration platform for code generation and aws cloud deployment automation`

Modules participating in the 'multi-agent ai orchestration platform for code generation and aws cloud deployment automation' domain.

**Modules in this context:**

- `.`

**Capabilities (1):**

- **.** — This is the root module of a multi-agent AI system that exposes a FastAPI-based REST API for interacting with AWS Bedrock-powered conversational agents. It orchestrates query processing across different AI personas (via `agent.py` using LangGraph state machines), builds application code from requirements, and deploys generated builds to AWS infrastructure (Lambda/ECS) with optional GitLab integration. The module bundles deployment artifacts (Dockerfile, docker-compose.yml, IAM-policy.json, requirements.txt) for containerized execution on port 8000, and centralizes environment-driven configuration via `config.py`. It depends on a `services` package (builder, deployer, cloud.aws, gitlab_pusher) for build/deploy workflows and supports multi-format file ingestion (xlsx, docx, pdf, csv, html, markdown).

## `multi-agent system user interface / test console`

Modules participating in the 'multi-agent system user interface / test console' domain.

**Modules in this context:**

- `ui`

**Capabilities (1):**

- **ui** — Provides the static HTML frontend for a Multi-Agent Test Console, rendering the UI through which users select agents, submit queries, and view results from the multi-agent system. This module is isolated in the dependency graph, serving as a standalone presentation layer with no direct code-level imports to or from other modules.

## `repository governance / github configuration`

Modules participating in the 'repository governance / github configuration' domain.

**Modules in this context:**

- `.github`

**Capabilities (1):**

- **.github** — Holds GitHub-specific repository configuration, currently containing a CODEOWNERS file that defines review and approval ownership rules mapping paths in the repository to responsible individuals or teams. This module is isolated with no code-level dependencies; it influences GitHub's pull request review workflow rather than runtime behavior.

## `web frontend / presentation layer`

Modules participating in the 'web frontend / presentation layer' domain.

**Modules in this context:**

- `templates`

**Capabilities (1):**

- **templates** — Holds the HTML view templates for the web application, currently containing `index.html` which defines the structure and layout of the main landing/entry page rendered to users. The module is isolated in the dependency graph, meaning it is not directly imported by other Python modules but is presumably loaded at runtime by a web framework's template engine.
