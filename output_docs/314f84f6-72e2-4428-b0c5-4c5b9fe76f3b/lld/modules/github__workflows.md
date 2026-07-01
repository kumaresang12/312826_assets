# Module — `.github/workflows` (LLD)

The `.github/workflows` module defines the repository's GitHub Actions pipeline, exposing a single `asset-deployment workflow` that orchestrates the build, test, and deploy lifecycle for the Integration Hub container. This workflow delegates the heavy lifting to a reusable workflow hosted in `Accenture-NEU/312826_ci-cd/.github/workflows/py-k8s-build-deploy.yml`, which produces a Docker image, pushes it to AWS ECR, and rolls out the artifact to an AWS EKS cluster. The module's public surface is the workflow definition itself—consumed by GitHub's event dispatcher on push or manual trigger—rather than any runtime code exported to other modules.

Zero fan-in and zero fan-out in the application dependency graph confirm this module's isolation: it is infrastructure-as-code that sits outside the Python codebase's import structure, acting solely as the composition root for CI/CD automation. The three external collaborators (the reusable workflow, AWS ECR, and AWS EKS) are referenced declaratively in YAML rather than through language-level imports, which is why they appear as external surface dependencies rather than internal modules. Developers modifying build steps, container registry configuration, or deployment targets will work here, but the module imposes no coupling on the application's runtime architecture.

For the complete file inventory and manifest details, see the **Codebase Guide** entry for `.github/workflows`, which enumerates `asset-deployment.yml` and any future workflow additions.

_Domain hint: `CI/CD pipeline / DevOps automation`_

## Responsibility

Defines the GitHub Actions CI/CD workflow for the repository, delegating to a reusable workflow (`Accenture-NEU/312826_ci-cd/.github/workflows/py-k8s-build-deploy.yml`) to build the Integration Hub Docker image, run tests, push the image to AWS ECR, and deploy the resulting artifact to an AWS EKS cluster. This module is isolated in the internal dependency graph — it is infrastructure configuration rather than application code — and serves as the entry point for automated build-and-deploy triggers.

## At a glance

| Dimension | Value |
|---|---|
| Files | 1 |
| Public surface | 1 symbol(s) |
| Collaborators | 3 |
| Fan-in | 0 module(s) |
| Fan-out | 0 module(s) |

## Public surface

- `asset-deployment workflow`

## Files in this module

| File | Purpose | Exports |
|---|---|---|
| `.github/workflows/asset-deployment.yml` | Defines a GitHub Actions workflow that orchestrates the CI/CD pipeline for the Integration Hub ap… | `asset-deployment workflow`, `Docker image pushed to ECR`, `Kubernetes deployment to EKS` |


---

**Related surfaces.** [Codebase Guide entry](../../guide/modules/github__workflows.md) · [LLD overview](../index.md) · [HLD Components](../../hld/components.md)
