# AI-driven software development lifecycle automation: multi-agent code generation, packaging, and AWS cloud deployment Documentation — Quality and coverage

<!-- alpha8-narrative:overview -->
## Overview

This page reports on the documentation pipeline's coverage of the codebase, showing how much substrate the analysis successfully captured. The pipeline processed 93 files and extracted 164 embedded code fragments, which feed the semantic search and navigation features elsewhere in the docs. From those files, the system identified 14 modules, 8 distinct entities, and 11 routes with full detail records, indicating a reasonably complete view of the application's structure.

The pipeline ran without degradation—no files were skipped due to parsing errors, size limits, or unsupported formats. This means the tables and cross-references below reflect the true shape of the repository at analysis time. If coverage drops in future runs, the `degraded_reasons` field will surface which files or patterns caused trouble.

Use the counts below to verify that expected routes, modules, or entity types appear in the extracted substrate. Missing items usually point to file extensions or directory structures the pipeline doesn't yet recognize.
<!-- /alpha8-narrative:overview -->
This page measures how well the codebase **explains itself** to future readers. The signals are derived from facts the upstream agents already extract — no extra LLM calls — so they're stable across re-runs and citation-friendly.

## Documentation coverage

| Signal | Documented | Total | Coverage |
|---|---|---|---|
| Public functions / classes with a docstring | 105 | 108 | 97% |
| HTTP routes with a handler docstring | 11 | 11 | 100% |
| Entity fields with a description | 0 | 99 | 0% |
| Modules with a README | 1 | 13 | 8% |
| Public symbols referenced from a test file | 0 | 70 | 0% |

### Entities with no field descriptions

First 8 entities whose fields are all undocumented. ORM-aware plugins (SQLAlchemy `Column(comment=...)`, TypeORM `@Column({ comment: ... })`, Django `help_text=...`) populate this field — empty here means the schema doesn't carry one.

| Entity | Fields | Source |
|---|---|---|
| `AgentState` | 6 | `agent.py:13` |
| `QueryResponse` | 7 | `app.py:131` |
| `BuildResponse` | 15 | `app.py:142` |
| `DeployRequest` | 5 | `app.py:162` |
| `DeployResponse` | 14 | `app.py:188` |
| `Config` | 34 | `config.py:8` |
| `BuildArtifact` | 5 | `services/cloud/base.py:15` |
| `DeploymentResult` | 13 | `services/cloud/base.py:25` |

### Modules with no README

First 12 modules without a `README{.md,.rst,.txt}` file directly inside the module directory.

- `.github`
- `.github/workflows`
- `api-collection`
- `bruno/environments`
- `k8s`
- `output_docs/8aa3672f-6cb5-47d4-b649-36f876ac7c4c`
- `output_docs/ef2032b6-2b50-4b2d-86b8-ec6d1e49628f`
- `services`
- `services/cloud`
- `skills/agents`
- `templates`
- `ui`

### Public symbols with no test reference

First 12 of 70 public symbols whose short name doesn't appear in any test file's source. Searched across **0** test file(s) detected by path convention. Substring-based: a comment in a test file that mentions the symbol counts as a reference, so the real number is a lower bound on under-tested code.

| Symbol | Kind | Source |
|---|---|---|
| `agent.py::AgentState` | `class` | `agent.py:13` |
| `agent.py::Agent` | `class` | `agent.py:23` |
| `agent.py::Agent.run_query` | `function` | `agent.py:208` |
| `app.py::lifespan` | `function` | `app.py:32` |
| `app.py::QueryResponse` | `class` | `app.py:131` |
| `app.py::BuildResponse` | `class` | `app.py:142` |
| `app.py::DeployRequest` | `class` | `app.py:162` |
| `app.py::DeployRequest.not_empty` | `function` | `app.py:170` |
| `app.py::DeployRequest.valid_environment` | `function` | `app.py:178` |
| `app.py::DeployResponse` | `class` | `app.py:188` |
| `app.py::root` | `function` | `app.py:207` |
| `app.py::agents_frontend` | `function` | `app.py:213` |

---

## Pipeline health

These are operational counters — useful for triaging a degraded run, not for measuring the codebase itself.

### Ingestion

| Signal | Count |
|---|---|
| Parsed files | 93 |
| File summaries | 93 |
| Module summaries | 14 |
| Indexable chunks in vector store (Ask coverage) | 164 |
| File summaries that fell back to a degraded summary | 0 |
| Module summaries that fell back to a degraded summary | 0 |

### Static analysis

| Signal | Count |
|---|---|
| HTTP routes detected | 11 |
| Routes with no resolved handler | 0 |
| Entities detected | 8 |
| Entities with no extracted fields | 0 |

### Runtime behaviour

| Signal | Count |
|---|---|
| Sequence flows derived | 11 |
| Flows with zero call-edge steps | 0 |

### Diagrams

| Signal | Count |
|---|---|
| Diagrams rendered | 10 |
| Diagrams skipped (with a reason) | 3 |

**Skip reasons**

- `sequence` x 1 — no actionable hops for GET /api/agents: all 5 flow step(s) were either render-time noise (decorators, builtins, helpers) or self-calls
- `sequence` x 1 — no actionable hops for GET /api/builds: all 4 flow step(s) were either render-time noise (decorators, builtins, helpers) or self-calls
- `sequence` x 1 — no actionable hops for GET /api/health: all 2 flow step(s) were either render-time noise (decorators, builtins, helpers) or self-calls
