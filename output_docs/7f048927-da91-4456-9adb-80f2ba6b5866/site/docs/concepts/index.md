# AI-driven software development lifecycle automation: multi-agent code generation, packaging, and AWS cloud deployment Documentation — Concepts

<!-- alpha8-narrative:overview -->
## Overview

This page catalogs the domain concepts that structure the Integration Hub codebase. The system is a multi-agent AI orchestration platform for code generation and AWS cloud deployment automation, exposing its capabilities through a FastAPI REST API. Fourteen bounded contexts have been identified, each representing a distinct capability or organizational concern within the repository.

The root context defines the core multi-agent system itself, while supporting contexts handle repository governance through `.github` configuration, CI/CD automation via reusable GitHub Actions workflows, and API testing through Bruno collections. The `api-collection` and `bruno` modules provide executable HTTP request specifications for testing the platform's build, deployment, and query workflows, giving developers and operators a way to validate behavior against the live system. Additional contexts cover environment configuration for local development and the operational concerns that keep the platform running.

The capability list below breaks down each context by name, description, and the role it plays in the overall architecture. Use this inventory to understand how responsibilities are distributed across the codebase and to locate the code that implements each domain concern.
<!-- /alpha8-narrative:overview -->
Domain-level view of the system: bounded contexts, business capabilities, the actors who use them, and a narrative data model. Companion to the technical Reference surface — same source data, different framing for a non-technical reader.

| Area | Count | Page |
|---|---|---|
| Bounded contexts | 14 | [contexts.md](contexts.md) |
| Business capabilities | 14 | [capability-matrix.md](capability-matrix.md) |
| Actors | 0 | [actors.md](actors.md) |
| Domain entities | 8 | [data-model.md](data-model.md), [terms.md](terms.md) |

Pages:

- [Bounded contexts](contexts.md) — independent areas of the domain, each with its own language and rules.
- [Actors](actors.md) — who interacts with the system, and which capabilities they use.
- [Capability matrix](capability-matrix.md) — capability × bounded-context × code (modules + routes) join.
- [Glossary](terms.md) — alphabetical reference for every entity and capability name.
- [Data model](data-model.md) — narrative ER with the top-20 most central entities.
