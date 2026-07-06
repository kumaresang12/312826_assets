# Enterprise knowledge-base retrieval and research automation via conversational AI agents Documentation — Quality and coverage

<!-- alpha8-narrative:overview -->
## Overview

This page reports the documentation pipeline's coverage of the codebase. The analysis captured **11 files** and generated **15 embeddings** across **2 modules**, providing a baseline view of how much structure the system extracted for search and reference.

The pipeline ran without degradation—no files were skipped due to size limits, parse errors, or unsupported formats. All discovered substrate made it through the extraction phase cleanly. The embedding count reflects the number of semantic chunks indexed for search, which will power doc lookup and cross-reference features.

Use the tables below to review which files contributed embeddings and how the coverage breaks down by module. If key parts of the codebase appear absent, check whether they fall outside the configured scan paths or file type filters.
<!-- /alpha8-narrative:overview -->
This page measures how well the codebase **explains itself** to future readers. The signals are derived from facts the upstream agents already extract — no extra LLM calls — so they're stable across re-runs and citation-friendly.

## Documentation coverage

| Signal | Documented | Total | Coverage |
|---|---|---|---|
| Public functions / classes with a docstring | 4 | 8 | 50% |
| HTTP routes with a handler docstring | 0 | 0 | — |
| Entity fields with a description | 0 | 0 | — |
| Modules with a README | 0 | 1 | 0% |
| Public symbols referenced from a test file | 0 | 6 | 0% |

### Undocumented public symbols

First 4 of 4 undocumented symbols (public-name heuristic).

| Symbol | Kind | Source |
|---|---|---|
| `agent.py::AgentState` | `class` | `agent.py:14` |
| `agent.py::agent_node` | `function` | `agent.py:25` |
| `agent.py::build_graph` | `function` | `agent.py:31` |
| `agent.py::run_agent` | `function` | `agent.py:42` |

### Modules with no README

First 1 modules without a `README{.md,.rst,.txt}` file directly inside the module directory.

- `.github`

### Public symbols with no test reference

First 6 of 6 public symbols whose short name doesn't appear in any test file's source. Searched across **0** test file(s) detected by path convention. Substring-based: a comment in a test file that mentions the symbol counts as a reference, so the real number is a lower bound on under-tested code.

| Symbol | Kind | Source |
|---|---|---|
| `agent.py::AgentState` | `class` | `agent.py:14` |
| `agent.py::agent_node` | `function` | `agent.py:25` |
| `agent.py::build_graph` | `function` | `agent.py:31` |
| `agent.py::run_agent` | `function` | `agent.py:42` |
| `em_tool.py::set_subject_token` | `function` | `em_tool.py:41` |
| `em_tool.py::search_knowledge_base` | `function` | `em_tool.py:98` |

---

## Pipeline health

These are operational counters — useful for triaging a degraded run, not for measuring the codebase itself.

### Ingestion

| Signal | Count |
|---|---|
| Parsed files | 11 |
| File summaries | 11 |
| Module summaries | 2 |
| Indexable chunks in vector store (Ask coverage) | 15 |
| File summaries that fell back to a degraded summary | 0 |
| Module summaries that fell back to a degraded summary | 0 |

### Static analysis

| Signal | Count |
|---|---|
| HTTP routes detected | 0 |
| Routes with no resolved handler | 0 |
| Entities detected | 0 |
| Entities with no extracted fields | 0 |

### Runtime behaviour

| Signal | Count |
|---|---|
| Sequence flows derived | 0 |
| Flows with zero call-edge steps | 0 |

### Diagrams

| Signal | Count |
|---|---|
| Diagrams rendered | 0 |
| Diagrams skipped (with a reason) | 3 |

**Skip reasons**

- `architecture` x 1 — no inter-module imports
- `er` x 1 — no entities extracted
- `sequence` x 1 — no routes extracted from static analysis
