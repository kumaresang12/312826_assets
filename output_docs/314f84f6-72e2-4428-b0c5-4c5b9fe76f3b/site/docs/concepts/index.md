# AI-driven software delivery automation — natural-language requirements to generated, built, and cloud-deployed applications Documentation — Concepts

<!-- alpha8-narrative:overview -->
## Overview

This page catalogs the bounded contexts and capabilities discovered across the repository. The analysis identified 14 distinct contexts, each representing a coherent domain or subsystem with its own concerns and vocabulary. These contexts range from core platform capabilities to supporting tooling and infrastructure.

The most prominent context is the multi-agent AI orchestration platform, which exposes a FastAPI web service in `app.py` for cloud-based code generation and deployment automation. Adjacent to this are CI/CD pipeline definitions managed through GitHub Actions workflows, and API testing collections built with the Bruno client for both the application generation platform and assessment query services. Together these contexts form the operational backbone: the platform generates and deploys code, while the CI/CD and testing contexts ensure quality and reproducibility.

The tables below enumerate all 14 contexts with their associated capabilities, linking each to the files where they manifest. Use this inventory to understand the system's conceptual boundaries and locate the code that implements each domain.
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
