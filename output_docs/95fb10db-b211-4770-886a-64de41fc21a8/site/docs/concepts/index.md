# AI-driven software development lifecycle automation: multi-agent code generation, packaging, and AWS cloud deployment Documentation — Concepts

<!-- alpha8-narrative:overview -->
## Overview

This page catalogs the domain model discovered across the repository, identifying twelve bounded contexts and their associated capabilities. The analysis surfaces how different parts of the codebase are organized around distinct technical concerns, from the root multi-agent AI orchestration platform that exposes a FastAPI REST API, to infrastructure components like the `k8s` deployment manifests that package six agent microservices for the platform.

Key contexts include the GitHub Actions-based CI/CD automation under `workflows`, repository governance configuration in `.github`, and an API testing collection in `api-collection` that documents HTTP request specifications for the agent-driven build and deployment platform. These contexts reflect a system architecture that separates concerns between agent orchestration, cloud deployment automation, and operational infrastructure.

The tables below enumerate all detected contexts and capabilities, showing where each maps to the codebase and what responsibilities it carries. Use this page to understand the system's conceptual boundaries and to locate which modules own specific domain responsibilities.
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
