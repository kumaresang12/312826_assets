# Module — `.github/workflows`

_Domain hint: `CI/CD pipeline / DevOps automation`_

## Responsibility

Defines the GitHub Actions CI/CD workflow for the repository, delegating to a reusable workflow (`Accenture-NEU/312826_ci-cd/.github/workflows/py-k8s-build-deploy.yml`) to build the Integration Hub Docker image, run tests, push the image to AWS ECR, and deploy the resulting artifact to an AWS EKS cluster. This module is isolated in the internal dependency graph — it is infrastructure configuration rather than application code — and serves as the entry point for automated build-and-deploy triggers.

## Public surface

- `asset-deployment workflow`

## Collaborators

- `Accenture-NEU/312826_ci-cd/.github/workflows/py-k8s-build-deploy.yml`
- `AWS ECR`
- `AWS EKS`

## Files in this module

| File | Purpose | Exports |
|---|---|---|
| `.github/workflows/asset-deployment.yml` | Defines a GitHub Actions workflow that orchestrates the CI/CD pipeline for the Integration Hub ap… | `asset-deployment workflow`, `Docker image pushed to ECR`, `Kubernetes deployment to EKS` |

---

See also: [Modules index](index.md) — every module in this run.
