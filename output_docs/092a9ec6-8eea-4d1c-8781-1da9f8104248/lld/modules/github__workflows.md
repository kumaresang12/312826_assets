# Module — `.github/workflows` (LLD)

The `.github/workflows` module serves as the composition root for CI/CD automation, defining the lone `asset-deployment workflow` that orchestrates Docker image builds, test execution, ECR pushes, and EKS deployments for the Integration Hub application. This workflow delegates nearly all substantive logic to an external reusable workflow at `Accenture-NEU/312826_ci-cd/.github/workflows/py-k8s-build-deploy.yml@dev`, treating the upstream repository as the true implementation authority. The module's collaborators—AWS ECR and AWS EKS—reflect the cloud infrastructure targets, while the zero fan-in and zero fan-out reveal complete isolation from the rest of the codebase: no internal Python modules call into this directory, and it calls into none of them.

This isolation is typical for workflow automation but carries an implication for readers tracing dependencies: changes to build or deployment logic will require edits in the external reusable workflow, not here. The single file, `asset-deployment.yml`, acts purely as a trigger-and-parameterization layer, binding repository events to the upstream pipeline definition. For onboarding engineers, this means the substantive deployment surface lives outside this repository's version control, with the local workflow acting as a thin invocation stub.

For the file-level breakdown and line counts, consult the **Codebase Guide** entry for `.github/workflows`, which enumerates the sole YAML file and its purpose within the broader GitHub Actions event model.

_Domain hint: `CI/CD automation and cloud deployment infrastructure`_

## Responsibility

Defines the GitHub Actions CI/CD workflow for the Integration Hub application, delegating to a reusable upstream workflow (`py-k8s-build-deploy.yml`) to build Docker images, run tests, push to AWS ECR, and deploy to AWS EKS. This module is isolated within the repository (no internal fan-in/fan-out) and acts as the pipeline entry point invoked by GitHub on repository events.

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
| `.github/workflows/asset-deployment.yml` | Defines a GitHub Actions workflow for the Integration Hub application that orchestrates CI/CD by… | `asset-deployment workflow`, `Docker image to ECR`, `Kubernetes deployment to EKS` |


---

**Related surfaces.** [Codebase Guide entry](../../guide/modules/github__workflows.md) · [LLD overview](../index.md) · [HLD Components](../../hld/components.md)
