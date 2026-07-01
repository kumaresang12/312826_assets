# Module — `bruno/environments`

_Domain hint: `API client tooling / developer environment configuration`_

## Responsibility

Provides Bruno API client environment configuration for local development. Contains the `Local` environment definition used by the Bruno API testing tool to supply environment-specific variables (such as base URLs and credentials) when executing API requests against a locally-running instance of the application. This module is isolated from the rest of the codebase and consumed only by the Bruno tooling.

## Public surface

- `Local`

## Files in this module

| File | Purpose | Exports |
|---|---|---|
| `bruno/environments/Local.bru` | This file appears to be a Bruno API client environment configuration file for a 'Local' environme… | — |

---

See also: [Modules index](index.md) — every module in this run.
