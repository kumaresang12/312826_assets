# Module — `bruno` (LLD)

The `bruno` directory is an isolated testing artifact — a Bruno API client collection with zero fan-in and zero fan-out, serving purely as a manual testing and documentation harness for the system's HTTP endpoints. Its 12-item public surface spans health checks, the three-step assessment workflow (`Execute Assessment Step 1`, `Execute Assessment Step 2`, `Execute Assessment Step 3`), custom queries, and a suite of enhanced query scenarios including `Enhanced Query - Single File`, `Enhanced Query - Multiple Files`, `Enhanced Query - Sales Analysis Example`, and `Enhanced Query - Upload File`. Because no other module imports or depends on `bruno`, it does not participate in the codebase's dependency graph — it exists solely for developers and QA engineers to exercise the API interactively.

All 25 files are `.bru` request definitions plus workspace configuration (`bruno.json`, `collection.bru`) and a `README.md`. The lack of collaborators confirms that this is a leaf testing asset, not a runtime component, and its presence does not introduce coupling or layering concerns. For teams onboarding, this collection provides a concrete, executable specification of the API's assessment and analytics query workflows, making it a valuable reference when tracing how the system handles multi-step assessments or file upload analytics.

The Codebase Guide entry for `bruno` enumerates all request files and workspace metadata within this directory.

_Domain hint: `API testing / assessment & analytics query workflows`_

## Responsibility

This module is a Bruno API client collection that provides HTTP request definitions for manually testing and documenting the project's API endpoints. It is an isolated, standalone testing artifact (not imported by any code module) covering health checks, assessment workflow steps (Get Assessment Steps, Execute Step 1/2/3), custom queries, and a series of enhanced query scenarios including single/multiple file uploads, sales analysis, and customer analytics. The directory also contains Bruno workspace configuration (`bruno.json`, `collection.bru`) and a `README.md` documenting usage.

## At a glance

| Dimension | Value |
|---|---|
| Files | 25 |
| Public surface | 12 symbol(s) |
| Collaborators | 0 |
| Fan-in | 0 module(s) |
| Fan-out | 0 module(s) |

## Public surface

- `Health Check`
- `Get Assessment Steps`
- `Execute Assessment Step 1`
- `Execute Assessment Step 2`
- `Execute Assessment Step 3`
- `Custom Query`
- `Enhanced Query - Single File`
- `Enhanced Query - Multiple Files`
- `Enhanced Query - Sales Analysis Example`
- `Enhanced Query - Customer Analytics`
- `Enhanced Query - Upload File`
- `Upload and Analyze`

## Files in this module

| File | Purpose | Exports |
|---|---|---|
| `bruno/01-Health Check.bru` | This is an HTML template file that serves as the main entry point or homepage for the web applica… | — |
| `bruno/02-Get Assessment Steps.bru` | This is an HTML template file that serves as the main entry point or homepage for the web applica… | — |
| `bruno/03-Execute Assessment Step 1.bru` | This is an HTML template file that serves as the main entry point or homepage for the web applica… | — |
| `bruno/04-Execute Assessment Step 2.bru` | This is an HTML template file that serves as the main entry point or homepage for the web applica… | — |
| `bruno/05-Execute Assessment Step 3.bru` | This is an HTML template file that serves as the main entry point or homepage for the web applica… | — |
| `bruno/06-Custom Query.bru` | This is an HTML template file that serves as the main entry point or homepage for the web applica… | — |
| `bruno/07-Enhanced Query - Single File.bru` | This is an HTML template file that serves as the main entry point or homepage for the web applica… | — |
| `bruno/08-Enhanced Query - Multiple Files.bru` | This is an HTML template file that serves as the main entry point or homepage for the web applica… | — |
| `bruno/09-Enhanced Query - Sales Analysis Example.bru` | This is an HTML template file that serves as the main entry point or homepage for the web applica… | — |
| `bruno/10-Enhanced Query - Customer Analytics.bru` | This is an HTML template file that serves as the main entry point or homepage for the web applica… | — |
| `bruno/Custom Query.bru` | This is an HTML template file that serves as the main entry point or homepage for the web applica… | — |
| `bruno/Enhanced Query - Upload File.bru` | This is an HTML template file that serves as the main entry point or homepage for the web applica… | — |
| `bruno/Execute Step 1.bru` | This is an HTML template file that serves as the main entry point or homepage for the web applica… | — |
| `bruno/Execute Step 2.bru` | This is an HTML template file that serves as the main entry point or homepage for the web applica… | — |
| `bruno/Execute Step 3.bru` | This is an HTML template file that serves as the main entry point or homepage for the web applica… | — |
| `bruno/Get Assessment Steps.bru` | This is an HTML template file that serves as the main entry point or homepage for the web applica… | — |
| `bruno/Get Steps.bru` | This is an HTML template file that serves as the main entry point or homepage for the web applica… | — |
| `bruno/Health Check.bru` | This is an HTML template file that serves as the main entry point or homepage for the web applica… | — |
| `bruno/README.md` | This is an HTML template file that serves as the main entry point or homepage for the web applica… | — |
| `bruno/Step 1.bru` | This is an HTML template file that serves as the main entry point or homepage for the web applica… | — |
| `bruno/Step 2.bru` | This is an HTML template file that serves as the main entry point or homepage for the web applica… | — |
| `bruno/Step 3.bru` | This is an HTML template file that serves as the main entry point or homepage for the web applica… | — |
| `bruno/Upload and Analyze.bru` | This is an HTML template file that serves as the main entry point or homepage for the web applica… | — |
| `bruno/bruno.json` | This is an HTML template file that serves as the main entry point or homepage for the web applica… | — |
| `bruno/collection.bru` | This is an HTML template file that serves as the main entry point or homepage for the web applica… | — |


---

**Related surfaces.** [Codebase Guide entry](../../guide/modules/bruno.md) · [LLD overview](../index.md) · [HLD Components](../../hld/components.md)
