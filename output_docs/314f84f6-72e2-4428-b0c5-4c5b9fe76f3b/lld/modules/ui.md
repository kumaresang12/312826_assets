# Module — `ui` (LLD)

The `ui` directory holds a single HTML asset—`frontend_agents.html`—that serves as the standalone test console for interacting with multiple agents during development. Its responsibility is purely presentational: a sidebar for agent selection, a query input, and a results pane, all packaged as static markup. Because this module has zero fan-in and zero fan-out, it sits completely isolated in the dependency graph; no other module imports from it, and it imports nothing in return. That isolation is deliberate—this is a leaf artifact intended for manual testing workflows, not a component wired into production request paths.

The public surface exports only the HTML file itself, making this module trivially auditable but also signaling that any logic or state management lives elsewhere (likely in inline JavaScript or a separate runtime not tracked by the static import graph). Developers looking to modify the test console UI will find all markup and embedded scripts in this single file, with no collaborators to coordinate. For a complete file listing and additional context on how this module fits into the broader testing strategy, consult the Codebase Guide entry for `ui`.

_Domain hint: `Multi-agent testing / developer tooling UI`_

## Responsibility

Provides the standalone frontend view layer for a multi-agent test console, delivering an HTML page with a sidebar for agent selection, a query input area, and a results display section. This module is isolated in the dependency graph (no fan-in or fan-out), serving purely as a static UI asset for testing and interacting with multiple agents.

## At a glance

| Dimension | Value |
|---|---|
| Files | 1 |
| Public surface | 1 symbol(s) |
| Collaborators | 0 |
| Fan-in | 0 module(s) |
| Fan-out | 0 module(s) |

## Public surface

- `frontend_agents.html`

## Files in this module

| File | Purpose | Exports |
|---|---|---|
| `ui/frontend_agents.html` | Provides an HTML user interface for a multi-agent test console. It includes a sidebar for agent s… | — |


---

**Related surfaces.** [Codebase Guide entry](../../guide/modules/ui.md) · [LLD overview](../index.md) · [HLD Components](../../hld/components.md)
