# Module — `bruno/environments` (LLD)

The `bruno/environments` directory isolates Bruno environment configuration for local API testing, exporting a single `Local` symbol that defines environment-specific variables consumed by the Bruno client during request execution. With zero fan-in and zero fan-out, this module sits as a leaf node in the dependency graph—no other module imports its definitions, and it pulls in no application code itself. This complete decoupling is intentional: environment files are data artifacts read by the testing toolchain rather than code consumed by the runtime system.

The public surface consists solely of `Local`, which maps to the `Local.bru` file containing key-value pairs for endpoints, credentials, or feature flags scoped to a local development environment. The absence of collaborators signals that engineers modifying connection strings or test tokens here will not trigger recompilation elsewhere in the codebase. For teams working across staging, production, or CI environments, this structure suggests parallel sibling modules would live at the same level rather than importing shared environment logic.

For the complete file listing and any additional `.bru` configurations added to this module, consult the **Codebase Guide** entry for `bruno/environments`.

_Domain hint: `API testing / developer tooling configuration`_

## Responsibility

Provides Bruno environment configuration for local API testing/development. Contains the `Local.bru` file defining environment-specific variables consumed by Bruno when executing requests against a local setup. This module is isolated with no inter-module dependencies.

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
| `bruno/environments/Local.bru` | This is an HTML template file that serves as the main entry point or homepage for the web applica… | — |


---

**Related surfaces.** [Codebase Guide entry](../../guide/modules/bruno__environments.md) · [LLD overview](../index.md) · [HLD Components](../../hld/components.md)
