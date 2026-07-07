# AI-driven software development lifecycle automation: multi-agent code generation, packaging, and AWS cloud deployment Documentation — Concepts

<!-- alpha8-narrative:overview -->
## Overview

This page catalogs the bounded contexts and capabilities detected across the repository. The analysis has identified 12 distinct contexts, each representing a cohesive area of responsibility within the system. These range from the root multi-agent AI orchestration platform that exposes a FastAPI REST API, to specialized domains like repository governance, CI/CD automation, and Kubernetes deployment infrastructure.

The most prominent capabilities center on `workflows` for GitHub Actions-based deployment pipelines and `k8s` manifests that package six agent microservices for the `riai-agents` platform. The `api-collection` module surfaces a Bruno-based API documentation suite for the AI-agent-driven application build and query platform, while `.github` holds configuration like CODEOWNERS for repository governance.

Use the tables below to explore how each context maps to specific capabilities, understand the scope of each bounded area, and identify which parts of the codebase correspond to which conceptual domains. This view helps orient new contributors to the system's logical structure and clarifies where to look when working on a particular concern.
<!-- /alpha8-narrative:overview -->
Domain-level view of the system: bounded contexts, business capabilities, the actors who use them, and a narrative data model. Companion to the technical Reference surface — same source data, different framing for a non-technical reader.

| Area | Count | Page |
|---|---|---|
| Bounded contexts | 12 | [contexts.md](contexts.md) |
| Business capabilities | 12 | [capability-matrix.md](capability-matrix.md) |
| Actors | 0 | [actors.md](actors.md) |
| Domain entities | 8 | [data-model.md](data-model.md), [terms.md](terms.md) |

Pages:

- [Bounded contexts](contexts.md) — independent areas of the domain, each with its own language and rules.
- [Actors](actors.md) — who interacts with the system, and which capabilities they use.
- [Capability matrix](capability-matrix.md) — capability × bounded-context × code (modules + routes) join.
- [Glossary](terms.md) — alphabetical reference for every entity and capability name.
- [Data model](data-model.md) — narrative ER with the top-20 most central entities.
