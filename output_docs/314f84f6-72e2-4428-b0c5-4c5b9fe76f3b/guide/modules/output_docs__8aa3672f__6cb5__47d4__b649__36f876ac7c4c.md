# Module — `output_docs/8aa3672f-6cb5-47d4-b649-36f876ac7c4c`

_Domain hint: `Automated software documentation generation / repository analysis pipeline output`_

## Responsibility

This module is an isolated output artifact directory containing the complete set of generated documentation deliverables for a single documentation-generation run (identified by UUID `8aa3672f-6cb5-47d4-b649-36f876ac7c4c`). It captures each stage of an automated repository-analysis pipeline as sequential markdown reports: run metadata (`00-run-summary.md`), the final selected functional specification (`01-selected-result.md`), repository ingestion profile (`02-ingestion.md`), static code analysis (`03-static-analysis.md`), runtime behavior inference (`04-runtime-inference.md`), business semantics mapping (`05-business-semantics.md`), the generated functional specification (`06-documentation.md`), and a critic/quality assurance report (`07-critic.md`). Together these files form an audit trail and deliverable bundle documenting a target web application's actors, business capabilities, workflows, business rules, and technical architecture.

## Public surface

- `00-run-summary.md`
- `01-selected-result.md`
- `02-ingestion.md`
- `03-static-analysis.md`
- `04-runtime-inference.md`
- `05-business-semantics.md`
- `06-documentation.md`
- `07-critic.md`

## Files in this module

| File | Purpose | Exports |
|---|---|---|
| `output_docs/8aa3672f-6cb5-47d4-b649-36f876ac7c4c/00-run-summary.md` | This file records metadata about a documentation generation run, capturing the run identifier, re… | — |
| `output_docs/8aa3672f-6cb5-47d4-b649-36f876ac7c4c/01-selected-result.md` | This file contains a comprehensive functional specification document for a web application, cover… | `Functional specification markdown document`, `Executive Summary`, `Actors analysis`, … (+8) |
| `output_docs/8aa3672f-6cb5-47d4-b649-36f876ac7c4c/02-ingestion.md` | This file documents the results of a repository ingestion process, capturing the technical profil… | — |
| `output_docs/8aa3672f-6cb5-47d4-b649-36f876ac7c4c/03-static-analysis.md` | This file documents the results of static code analysis for a project, including symbol graphs, d… | — |
| `output_docs/8aa3672f-6cb5-47d4-b649-36f876ac7c4c/04-runtime-inference.md` | This file documents the results of runtime behavior inference analysis for a codebase. It catalog… | `Technical Sequence Flows`, `State Transitions`, `End To End Transaction Paths`, … (+6) |
| `output_docs/8aa3672f-6cb5-47d4-b649-36f876ac7c4c/05-business-semantics.md` | This file documents a business semantics analysis of a system, capturing the system's purpose, bu… | `System Purpose`, `Business Capabilities By Domain`, `Business Capabilities`, … (+5) |
| `output_docs/8aa3672f-6cb5-47d4-b649-36f876ac7c4c/06-documentation.md` | This file is a generated functional specification document for a web application. It provides a s… | `Functional Specification document`, `Executive Summary`, `Actors`, … (+6) |
| `output_docs/8aa3672f-6cb5-47d4-b649-36f876ac7c4c/07-critic.md` | This file documents the results of a critical analysis phase for a repository scan, listing verif… | `Confidence Score`, `Issues list`, `Unsupported Claims list`, … (+2) |

---

See also: [Modules index](index.md) — every module in this run.
