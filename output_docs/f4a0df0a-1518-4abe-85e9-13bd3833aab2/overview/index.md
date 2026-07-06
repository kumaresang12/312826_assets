# Enterprise knowledge-base retrieval and research automation via conversational AI agents Documentation

<!-- alpha8-narrative:overview -->
## Overview

This repository delivers a single-purpose AI service: a containerized research agent that answers questions by searching an enterprise knowledge base on behalf of authenticated users. At its core, a LangGraph ReAct loop orchestrates an LLM to reason through multi-step queries, calling out to a dedicated search tool (`em_tool.py`) that performs Keycloak on-behalf-of token exchange to preserve the caller's identity and access rights. The service exposes an Agent-to-Agent HTTP API over FastAPI, wrapped by a Mangum handler so it can run as an AWS Lambda function or inside an EKS pod.

The deployment pipeline in `.github/asset-deployment.yml` packages the application as a Docker image, pushes it to Amazon ECR, and provisions it to EKS, giving operations teams a repeatable path from commit to production. Because the codebase is self-contained—no internal module dependencies, just the agent logic and the knowledge-base tool—it deploys and scales independently of other services.

The tables below enumerate configuration files, key Python modules, and the tooling that supports the agent's reasoning and authentication workflows. Use them to locate the specific components behind each capability or to trace how a query flows from the HTTP boundary through the LLM to the knowledge base and back.
<!-- /alpha8-narrative:overview -->
_Source: `https://github.com/Accenture-NEU/312826_assets` @ `2f8f9e34aa33`_

**Purpose.** This repository implements a standalone Knowledgebase Retriever Agent — a containerized AI service that exposes an Agent-to-Agent (A2A) HTTP API for executing research queries against an enterprise knowledge base. The root module composes a FastAPI/Starlette server with a LangGraph ReAct agent (`agent.py`) that drives an LLM via `langchain_litellm` and invokes a single authenticated knowledge-base search tool (`em_tool.py`), with Keycloak OBO token exchange for delegated access. It is packaged as an AWS Lambda container via a Mangum `handler` and shipped through the `.github/asset-deployment.yml` workflow, which builds the image, pushes it to Amazon ECR, and deploys it to Amazon EKS. The dependency graph is trivial (a single application module plus DevOps configuration, no internal edges), reflecting a self-contained deployable service rather than a multi-component system.

**Architecture style.** containerized single-service AI agent (LangGraph ReAct agent exposed over A2A HTTP, deployed as an AWS Lambda/EKS container)

**Primary domain.** Enterprise knowledge-base retrieval and research automation via conversational AI agents

## Key capabilities

- Expose an A2A-compatible HTTP API for agent-driven research queries
- Execute ReAct-style reasoning loops over an LLM using LangGraph
- Search an enterprise knowledge base as an agent tool with authenticated access
- Perform Keycloak on-behalf-of (OBO) token exchange for delegated user identity
- Deploy as a containerized workload to AWS (Lambda handler via Mangum, EKS via ECR pipeline)

## Business capabilities

### `devops / ci-cd infrastructure configuration`

- **.github** — Contains GitHub repository configuration including code ownership rules (CODEOWNERS) for review/approval routing and the CI/CD workflow definition (asset-deployment.yml) that triggers a reusable pipeline to build, containerize, push to Amazon ECR, and deploy the Integration Hub application to Amazon EKS.

### `enterprise knowledge-base retrieval / research ai agent (a2a protocol, aws lambda deployment)`

- **.** — This module is the root of a Knowledgebase Retriever Agent service — a containerized AI agent that exposes an Agent-to-Agent (A2A) HTTP API for performing research queries against an enterprise knowledge base. It composes a FastAPI/Starlette server (`server.py`) that delegates to a LangGraph-based ReAct agent (`agent.py`) which uses an LLM via `langchain_litellm` and a single tool (`em_tool.py`) for authenticated knowledge-base search with optional Keycloak OBO token exchange. The module is packaged as an AWS Lambda container (`Dockerfile`, with a Mangum `handler`) and described by `manifest.json` and `instructions.md` which define the agent's identity and research-oriented behavior. The graph reports this as an isolated module with no internal fan-in/fan-out, indicating it is a standalone deployable service rather than a shared library.

## Where to next

- [Architecture diagram](architecture-diagram.md) — the system Mermaid and a module breakdown.
- [Codebase Guide](../guide/index.md) — every directory the ingestion agent treated as a unit, with its responsibility and public surface.
- [Quality](../quality/index.md) — observability into what the run captured (routes, entities, embeddings) and what it skipped.
