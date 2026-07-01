# Module — `bruno` (LLD)

The `bruno` directory houses a Bruno API client collection—25 `.bru` request definitions and supporting configuration—that serves as external developer and QA tooling for exercising the project's assessment and query endpoints. Its public surface comprises twelve named request scenarios: `Health Check`, the three-step assessment execution sequence (`Execute Assessment Step 1`, `Execute Assessment Step 2`, `Execute Assessment Step 3`), `Custom Query`, and a family of enhanced query workflows (`Enhanced Query - Single File`, `Enhanced Query - Multiple Files`, `Enhanced Query - Sales Analysis Example`, `Enhanced Query - Customer Analytics`, `Enhanced Query - Upload File`, `Upload and Analyze`). With zero fan-in and zero fan-out, this module exists in complete isolation from the runtime codebase—it is not imported by any other module, nor does it depend on any; it functions solely as a manually triggered HTTP request library for interactive API exploration.

Because `bruno` carries no code-level collaborators, its purpose is documentation and developer ergonomics rather than architectural contribution. The collection configuration lives in `bruno.json` and `collection.bru`, and `README.md` provides usage guidance. This isolation means changes here cannot introduce layering violations or cyclic coupling, but it also signals that the API contract testing surface is manual and decoupled from automated CI verification unless the collection is explicitly invoked by a test harness outside this module.

For a file-by-file breakdown of the 25 request definitions and their intended workflows, consult the **Codebase Guide** entry for `bruno`, which enumerates every `.bru` file and the `README.md` that orients new users to the collection's structure.

_Domain hint: `API testing / developer tooling for an assessment and data-analysis query service`_

## Responsibility

This module is a Bruno API client collection that provides a suite of manually-runnable HTTP request definitions for testing and exercising the project's API endpoints. It covers health checks, assessment step retrieval and execution (steps 1–3), custom queries, and enhanced query workflows including single-file, multi-file, sales analysis, customer analytics, and file upload variants. The collection is isolated (no code-level fan-in or fan-out) and serves as external developer/QA tooling rather than a runtime dependency, with `bruno.json` and `collection.bru` acting as collection configuration and a `README.md` providing usage documentation.

## At a glance

| Dimension | Value |
|---|---|
| Files | 25 |
| Public surface | 14 symbol(s) |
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
- `bruno.json`
- `collection.bru`

## Files in this module

| File | Purpose | Exports |
|---|---|---|
| `bruno/01-Health Check.bru` | This is a Bruno API collection file defining a health check endpoint test. It specifies an HTTP G… | — |
| `bruno/02-Get Assessment Steps.bru` | This appears to be a Bruno API request configuration file for retrieving assessment steps, likely… | — |
| `bruno/03-Execute Assessment Step 1.bru` | This appears to be a Bruno API test or request file for executing the first step of an assessment… | — |
| `bruno/04-Execute Assessment Step 2.bru` | This is a Bruno API request file for executing step 2 of an assessment process. It likely defines… | — |
| `bruno/05-Execute Assessment Step 3.bru` | This file appears to be a Bruno API test or request definition for step 3 of an assessment execut… | — |
| `bruno/06-Custom Query.bru` | This appears to be a Bruno API client configuration file for testing a custom query endpoint. It… | — |
| `bruno/07-Enhanced Query - Single File.bru` | This appears to be a Bruno API test or request file for testing enhanced query functionality in a… | — |
| `bruno/08-Enhanced Query - Multiple Files.bru` | This is a Bruno HTTP request collection file (.bru format) that appears to define an enhanced que… | — |
| `bruno/09-Enhanced Query - Sales Analysis Example.bru` | This file defines a Bruno HTTP request/test for analyzing sales data with enhanced query capabili… | — |
| `bruno/10-Enhanced Query - Customer Analytics.bru` | Defines a Bruno API request specification for an enhanced customer analytics query. This file lik… | — |
| `bruno/Custom Query.bru` | This is a Bruno API collection file defining a custom query request. It appears to be an empty or… | — |
| `bruno/Enhanced Query - Upload File.bru` | This file appears to be a Bruno API collection request definition for uploading files with enhanc… | — |
| `bruno/Execute Step 1.bru` | This is a Bruno API request file that defines an HTTP request configuration for executing 'Step 1… | — |
| `bruno/Execute Step 2.bru` | This file appears to be a Bruno API client configuration or test step file, likely defining an HT… | — |
| `bruno/Execute Step 3.bru` | This file appears to be a Bruno API client test or request definition file for 'Execute Step 3',… | — |
| `bruno/Get Assessment Steps.bru` | Defines an API request configuration for retrieving assessment steps, likely part of a Bruno API… | — |
| `bruno/Get Steps.bru` | This is a Bruno API client request file for retrieving step data. It defines an HTTP GET request… | — |
| `bruno/Health Check.bru` | This is a Bruno HTTP request file for performing a health check endpoint test. It likely defines… | — |
| `bruno/README.md` | This is a README file that provides documentation and overview for the bruno project. It typicall… | — |
| `bruno/Step 1.bru` | This is a Bruno API request file that defines an HTTP request configuration. Bruno uses .bru file… | — |
| `bruno/Step 2.bru` | This is a Bruno API request file for testing a specific endpoint or workflow labeled as 'Step 2'.… | — |
| `bruno/Step 3.bru` | This is a Bruno HTTP request definition file (Step 3) that likely contains configuration for an A… | — |
| `bruno/Upload and Analyze.bru` | This file appears to be a Bruno API client configuration file (based on the .bru extension), like… | — |
| `bruno/bruno.json` | This is a configuration or data file with an unknown format (likely JSON based on the .json exten… | — |
| `bruno/collection.bru` | This appears to be a Bruno collection file, likely serving as a container or configuration for AP… | — |


---

**Related surfaces.** [Codebase Guide entry](../../guide/modules/bruno.md) · [LLD overview](../index.md) · [HLD Components](../../hld/components.md)
