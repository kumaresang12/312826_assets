# Module — `skills/agents` (LLD)

The `skills/agents` directory holds nine Markdown persona specifications that configure AI agents for distinct roles across a software-development lifecycle: `architect.md`, `business_analyst.md`, `coding_agent.md`, `deployment_agent.md`, `developer.md`, `scrum_master.md`, `tester.md`, `ui_developer.md`, and `ux_expert.md`. Each file is a prompt template that establishes the agent's expertise domain, behavioral constraints, and output formatting rules, allowing an orchestration layer to instantiate role-specific agents on demand. The module has zero fan-in and zero fan-out, reflecting its status as a pure data library with no code dependencies or runtime logic.

This isolation is by design: persona definitions are read-only artifacts consumed at a higher layer, insulating changes to agent prompts from the rest of the codebase. The public surface comprises all nine Markdown files, making every persona definition directly accessible to any orchestrator that scans the directory. Because the module holds no executable code and declares no collaborators, it cannot introduce coupling or layering violations, though it does impose a contract that consumers must parse Markdown and interpret the embedded persona structure.

For the complete file manifest and per-file purpose statements, see the **Codebase Guide** entry for `skills/agents`.

_Domain hint: `AI agent persona definitions for software development lifecycle automation`_

## Responsibility

Houses a collection of agent persona specification documents (Markdown prompt templates) that define distinct AI agent roles for a software-development lifecycle workflow. Each file configures the persona, expertise, behavioral guidelines, and output format for a specialized agent — covering architecture, business analysis, coding, deployment, development review, scrum facilitation, testing, UI development, and UX design. The module is isolated in the dependency graph and serves purely as a library of prompt/persona definitions consumable by an agent orchestration layer.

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
| `skills/agents/architect.md` | Defines the Architect agent persona responsible for system design, architecture documentation, an… | `Architect` |
| `skills/agents/business_analyst.md` | Defines the Business Analyst agent persona configuration, specifying expertise in market research… | `Business Analyst agent persona` |
| `skills/agents/coding_agent.md` | Defines the Coding Agent persona specification, detailing its role in generating production-ready… | `Coding Agent persona definition`, `FastAPI application generation rules`, `Project structure requirements` |
| `skills/agents/deployment_agent.md` | Defines the Deployment Agent persona responsible for deploying containerized applications to clou… | `Deployment Agent persona`, `deployment workflow`, `AWS ECS deployment procedures`, … (+1) |
| `skills/agents/developer.md` | Defines the persona, behavior, competencies, and output format guidelines for a Senior Software D… | — |
| `skills/agents/scrum_master.md` | Defines the persona, behavior, competencies, and output format guidelines for a Senior Scrum Mast… | `Senior Scrum Master / Agile Coach persona`, `retrospective facilitation guidelines`, `story creation guidelines` |
| `skills/agents/tester.md` | Defines the persona, behavior, competencies, and output format guidelines for a Senior QA Enginee… | `Senior QA Engineer / Test Specialist agent persona` |
| `skills/agents/ui_developer.md` | Defines the persona, behavior, and output format guidelines for a UI Developer / Data Visualizati… | — |
| `skills/agents/ux_expert.md` | This file defines the persona, competencies, and operational guidelines for a Senior UX Designer… | `ux_expert` |


---

**Related surfaces.** [Codebase Guide entry](../../guide/modules/skills__agents.md) · [LLD overview](../index.md) · [HLD Components](../../hld/components.md)
