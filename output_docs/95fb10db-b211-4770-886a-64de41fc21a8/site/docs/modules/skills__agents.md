# Module — `skills/agents`

_Domain hint: `AI agent persona definitions for software development lifecycle automation`_

## Responsibility

Houses a collection of agent persona specification documents (Markdown prompt templates) that define distinct AI agent roles for a software-development lifecycle workflow. Each file configures the persona, expertise, behavioral guidelines, and output format for a specialized agent — covering architecture, business analysis, coding, deployment, development review, scrum facilitation, testing, UI development, and UX design. The module is isolated in the dependency graph and serves purely as a library of prompt/persona definitions consumable by an agent orchestration layer.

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

See also: [Modules index](index.md) — every module in this run.
