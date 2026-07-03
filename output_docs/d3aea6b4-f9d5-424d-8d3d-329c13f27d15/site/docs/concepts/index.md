# Enterprise knowledge-base retrieval and research automation via conversational AI agents Documentation — Concepts

<!-- alpha8-narrative:overview -->
## Overview

This page catalogs the conceptual building blocks of the system, organizing them into bounded contexts and capabilities that define how different parts of the codebase relate to one another. The substrate reveals two primary contexts: one centered on DevOps and CI/CD infrastructure configuration, and another focused on enterprise knowledge-base retrieval through a research AI agent that uses the A2A protocol and deploys on AWS Lambda.

The `.github` capability manages repository-level concerns like code ownership rules through CODEOWNERS, establishing review workflows and administrative boundaries. The root capability represents the core service itself—a containerized AI agent designed for knowledge-base retrieval—and signals the architectural decision to package the agent for cloud deployment. These contexts reflect a separation between operational scaffolding and the domain logic of intelligent document search.

Use the tables below to explore how these capabilities break down into specific components, configurations, and integrations that implement each bounded context.
<!-- /alpha8-narrative:overview -->
Domain-level view of the system: bounded contexts, business capabilities, the actors who use them, and a narrative data model. Companion to the technical Reference surface — same source data, different framing for a non-technical reader.

| Area | Count | Page |
|---|---|---|
| Bounded contexts | 2 | [contexts.md](contexts.md) |
| Business capabilities | 2 | [capability-matrix.md](capability-matrix.md) |
| Actors | 0 | [actors.md](actors.md) |
| Domain entities | 0 | [data-model.md](data-model.md), [terms.md](terms.md) |

Pages:

- [Bounded contexts](contexts.md) — independent areas of the domain, each with its own language and rules.
- [Actors](actors.md) — who interacts with the system, and which capabilities they use.
- [Capability matrix](capability-matrix.md) — capability × bounded-context × code (modules + routes) join.
- [Glossary](terms.md) — alphabetical reference for every entity and capability name.
- [Data model](data-model.md) — narrative ER with the top-20 most central entities.
