# Module — `bruno/environments` (LLD)

The `bruno/environments` module defines environment configurations consumed by the Bruno API testing tool, decoupling request execution from hard-coded URLs or credentials. It exposes a single symbol, `Local`, which supplies environment-specific variables (base URLs, authentication tokens) for local development scenarios. With zero fan-in from the production codebase and zero fan-out to other modules, this is a pure leaf—its collaborators list is empty because Bruno reads the `.bru` files directly rather than importing them into the application runtime.

This isolation is intentional: the module lives entirely outside the dependency graph, serving only as data for an external tool. No other module depends on `bruno/environments`, and it depends on nothing in return, making it trivial to modify environment definitions without triggering cascading rebuilds or test failures. The single-file structure (`Local.bru`) keeps the configuration surface minimal, though teams scaling to multiple deployment targets (staging, production) will eventually add sibling `.bru` files here.

For the complete file listing and any additional environment definitions that may be introduced, consult the **Codebase Guide** entry for `bruno/environments`, which enumerates all `.bru` files and their respective purposes.

_Domain hint: `API client tooling / developer environment configuration`_

## Responsibility

Provides Bruno API client environment configuration for local development. Contains the `Local` environment definition used by the Bruno API testing tool to supply environment-specific variables (such as base URLs and credentials) when executing API requests against a locally-running instance of the application. This module is isolated from the rest of the codebase and consumed only by the Bruno tooling.

## At a glance

| Dimension | Value |
|---|---|
| Files | 1 |
| Public surface | 1 symbol(s) |
| Collaborators | 0 |
| Fan-in | 0 module(s) |
| Fan-out | 0 module(s) |

## Public surface

- `Local`

## Files in this module

| File | Purpose | Exports |
|---|---|---|
| `bruno/environments/Local.bru` | This file appears to be a Bruno API client environment configuration file for a 'Local' environme… | — |


---

**Related surfaces.** [Codebase Guide entry](../../guide/modules/bruno__environments.md) · [LLD overview](../index.md) · [HLD Components](../../hld/components.md)
