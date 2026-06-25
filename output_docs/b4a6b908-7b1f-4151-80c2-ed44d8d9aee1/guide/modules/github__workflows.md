# Module — `.github/workflows`

_Domain hint: `CI/CD automation and cloud deployment infrastructure`_

## Responsibility

Defines the GitHub Actions CI/CD workflow for the Integration Hub application, delegating to a reusable upstream workflow (`py-k8s-build-deploy.yml`) to build Docker images, run tests, push to AWS ECR, and deploy to AWS EKS. This module is isolated within the repository (no internal fan-in/fan-out) and acts as the pipeline entry point invoked by GitHub on repository events.

## Public surface

- `asset-deployment workflow`

## Collaborators

- `Accenture-NEU/312826_ci-cd/.github/workflows/py-k8s-build-deploy.yml@dev`
- `AWS ECR`
- `AWS EKS`

## Files in this module

| File | Purpose | Exports |
|---|---|---|
| `.github/workflows/asset-deployment.yml` | Defines a GitHub Actions workflow for the Integration Hub application that orchestrates CI/CD by… | `asset-deployment workflow`, `Docker image to ECR`, `Kubernetes deployment to EKS` |

---

See also: [Modules index](index.md) — every module in this run.
