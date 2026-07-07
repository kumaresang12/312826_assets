# Module — `.github`

_Domain hint: `DevOps / CI-CD infrastructure configuration`_

## Responsibility

Contains GitHub repository configuration including code ownership rules (CODEOWNERS) for review/approval routing and the CI/CD workflow definition (asset-deployment.yml) that triggers a reusable pipeline to build, containerize, push to Amazon ECR, and deploy the Integration Hub application to Amazon EKS.

## Public surface

- `CODEOWNERS`
- `asset-deployment workflow`

## Collaborators

- `Accenture-NEU/312826_ci-cd/.github/workflows/py-k8s-build-deploy.yml`

## Files in this module

| File | Purpose | Exports |
|---|---|---|
| `.github/CODEOWNERS` | This file defines code ownership rules for the repository, specifying which individuals or teams… | — |
| `.github/asset-deployment.yml` | This GitHub Actions workflow file orchestrates the CI/CD pipeline for the Integration Hub applica… | `asset-deployment workflow` |

---

See also: [Modules index](index.md) — every module in this run.
