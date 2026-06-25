# AI-driven software development lifecycle automation: multi-agent code generation, packaging, and AWS cloud deployment Documentation — Concepts

<!-- alpha8-narrative:overview -->
## Overview

This page catalogs the bounded contexts and capabilities discovered across the repository, surfacing the vocabulary and domain boundaries that structure the codebase. The analysis identifies 12 distinct contexts, each representing a cohesive area of concern with its own responsibility and conceptual boundaries.

The system centers on a multi-agent AI orchestration platform that automates code generation and AWS cloud deployment through a FastAPI-based REST API. Supporting contexts include CI/CD automation workflows, a Bruno API collection for testing and documentation, and Kubernetes deployment manifests for the `riai-agents` platform that package six agent microservices. Additional contexts span repository governance through GitHub configuration, web frontend templates, and infrastructure-as-code modules.

The table below details each capability with its owning context, description, and supporting evidence from the source tree. Use this mapping to understand how responsibilities partition across modules and where to look when working on features that cross context boundaries.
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
