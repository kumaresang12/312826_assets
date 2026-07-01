# Module — `output_docs/ef2032b6-2b50-4b2d-86b8-ec6d1e49628f`

_Domain hint: `Automated code analysis and documentation generation output`_

## Responsibility

This module is an isolated output directory containing the complete set of generated documentation artifacts for a single repository analysis run (identified by UUID ef2032b6-2b50-4b2d-86b8-ec6d1e49628f). It aggregates the multi-phase pipeline output: run metadata (`00-run-summary`), consolidated results (`01-selected-result`), ingestion findings (`02-ingestion`), static code analysis (`03-static-analysis`), runtime behavior inference (`04-runtime-inference`), business semantics (`05-business-semantics`), the final functional specification (`06-documentation`), diagram generation notes (`07-diagrams`), and a critic/verification review (`08-critic`). As an isolated leaf artifact directory with no code dependencies, it serves purely as the persisted deliverable of an automated repository documentation pipeline.

## Public surface

- `00-run-summary.md`
- `01-selected-result.md`
- `02-ingestion.md`
- `03-static-analysis.md`
- `04-runtime-inference.md`
- `05-business-semantics.md`
- `06-documentation.md`
- `07-diagrams.md`
- `08-critic.md`

## Files in this module

| File | Purpose | Exports |
|---|---|---|
| `output_docs/ef2032b6-2b50-4b2d-86b8-ec6d1e49628f/00-run-summary.md` | This file serves as a metadata summary document for a repository analysis run. It records key inf… | `Run summary metadata` |
| `output_docs/ef2032b6-2b50-4b2d-86b8-ec6d1e49628f/01-selected-result.md` | This file consolidates a comprehensive repository analysis report, aggregating results from inges… | `Tech Stack Profile`, `Module Map`, `Entry Points`, … (+26) |
| `output_docs/ef2032b6-2b50-4b2d-86b8-ec6d1e49628f/02-ingestion.md` | This markdown documentation file presents the results of a repository ingestion analysis. It capt… | `Tech Stack Profile`, `Module Map`, `Entry Points`, … (+9) |
| `output_docs/ef2032b6-2b50-4b2d-86b8-ec6d1e49628f/03-static-analysis.md` | This file is a static code analysis report that documents the results of analyzing a codebase. It… | `Symbol Graph`, `Dependency Graph`, `Api Catalog`, … (+17) |
| `output_docs/ef2032b6-2b50-4b2d-86b8-ec6d1e49628f/04-runtime-inference.md` | This documentation file describes runtime behavior inference for a system, covering technical seq… | `Technical Sequence Flows`, `State Transitions`, `End To End Transaction Paths`, … (+7) |
| `output_docs/ef2032b6-2b50-4b2d-86b8-ec6d1e49628f/05-business-semantics.md` | This documentation file captures the business semantics of a system, including its purpose, domai… | `System Purpose`, `Business Capabilities By Domain`, `Business Capabilities`, … (+8) |
| `output_docs/ef2032b6-2b50-4b2d-86b8-ec6d1e49628f/06-documentation.md` | This file is a comprehensive functional specification document that describes the system's busine… | `Executive Summary`, `Actors`, `Business Capabilities`, … (+6) |
| `output_docs/ef2032b6-2b50-4b2d-86b8-ec6d1e49628f/07-diagrams.md` | This file documents the reasons why various diagram types (system-context, architecture, sequence… | — |
| `output_docs/ef2032b6-2b50-4b2d-86b8-ec6d1e49628f/08-critic.md` | This file is a verification critique document that evaluates the quality and accuracy of generate… | — |

---

See also: [Modules index](index.md) — every module in this run.
