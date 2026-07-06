# Module — `.github`

_Domain hint: `repository governance / GitHub configuration`_

## Responsibility

Holds GitHub-specific repository configuration, currently containing a CODEOWNERS file that defines review and approval ownership rules mapping paths in the repository to responsible individuals or teams. This module is isolated with no code-level dependencies; it influences GitHub's pull request review workflow rather than runtime behavior.

## Public surface

- `CODEOWNERS`

## Files in this module

| File | Purpose | Exports |
|---|---|---|
| `.github/CODEOWNERS` | This file defines code ownership rules for the repository, specifying which individuals or teams… | — |

---

See also: [Modules index](index.md) — every module in this run.
