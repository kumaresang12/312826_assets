# Module — `skills/agents` (LLD)

The `skills/agents` directory holds nine Markdown files that serve as prompt templates for AI agent personas spanning the entire software delivery lifecycle. Each file—`architect.md`, `business_analyst.md`, `coding_agent.md`, `deployment_agent.md`, `developer.md`, `scrum_master.md`, `tester.md`, `ui_developer.md`, and `ux_expert.md`—defines a distinct role's expertise, competencies, behavioral guidelines, and output formatting conventions, effectively acting as a configuration catalog for role-specific prompt instantiation.

This module has zero fan-in and zero fan-out, reflecting its status as a leaf module that neither imports executable code nor is imported by other modules. The public surface exposes all nine persona specifications directly as readable Markdown artifacts rather than programmatic exports. Because this is a standalone prompt library rather than a code dependency, the module sits outside the typical layering hierarchy; no collaborators appear in the dependency graph, and no other module consumes these files through import statements.

For the complete file listing and per-file purpose annotations, consult the Codebase Guide entry for `skills/agents`.

_Domain hint: `AI agent persona definitions for software development lifecycle roles`_

## Responsibility

This module is a catalog of agent persona specifications defined as Markdown prompt templates. Each file describes a distinct role — Architect, Business Analyst, Coding Agent, Deployment Agent, Developer, Scrum Master, Tester, UI Developer, and UX Expert — outlining its expertise, competencies, behavioral guidelines, and output formatting rules. Collectively, these documents define a suite of specialized AI agent personas that can be instantiated to cover the full software delivery lifecycle from business analysis and UX design through architecture, coding, testing, and deployment. The module is isolated in the dependency graph, functioning as a standalone configuration/prompt library rather than executable code.

## At a glance

| Dimension | Value |
|---|---|
| Files | 9 |
| Public surface | 9 symbol(s) |
| Collaborators | 0 |
| Fan-in | 0 module(s) |
| Fan-out | 0 module(s) |

## Public surface

- `architect.md`
- `business_analyst.md`
- `coding_agent.md`
- `deployment_agent.md`
- `developer.md`
- `scrum_master.md`
- `tester.md`
- `ui_developer.md`
- `ux_expert.md`

## Files in this module

| File | Purpose | Exports |
|---|---|---|
| `skills/agents/architect.md` | Defines the Architect agent persona responsible for system design, architecture documentation, te… | `Architect` |
| `skills/agents/business_analyst.md` | Defines the Business Analyst agent persona specification, detailing its capabilities in market re… | `Business Analyst agent persona` |
| `skills/agents/coding_agent.md` | This file defines the Coding Agent persona, which is specialized in generating production-ready P… | `Coding Agent persona specification` |
| `skills/agents/deployment_agent.md` | Defines the Deployment Agent persona specification, which is responsible for deploying containeri… | — |
| `skills/agents/developer.md` | Defines the persona, competencies, behavior guidelines, and output formatting rules for a Senior… | — |
| `skills/agents/scrum_master.md` | This file defines the configuration and behavioral guidelines for a Senior Scrum Master / Agile C… | `Senior Scrum Master / Agile Coach persona`, `Scrum Master competencies`, `Agile coaching guidelines`, … (+1) |
| `skills/agents/tester.md` | Defines the persona, competencies, behavior guidelines, and output formatting rules for a Senior… | `Senior QA Engineer / Test Specialist persona` |
| `skills/agents/ui_developer.md` | Defines the persona, competencies, behavior guidelines, and output formatting rules for a UI Deve… | `UI Developer`, `Data Visualization Specialist` |
| `skills/agents/ux_expert.md` | Defines the persona, competencies, behavior guidelines, and output formatting rules for a Senior… | `Senior UX Designer / UI Expert agent specification` |


---

**Related surfaces.** [Codebase Guide entry](../../guide/modules/skills__agents.md) · [LLD overview](../index.md) · [HLD Components](../../hld/components.md)
