# Module — `services/cloud` (LLD)

The `services/cloud` module establishes a clean abstraction layer for cloud provider interactions, defining two core protocols—`CloudStorageProvider` and `CloudDeploymentProvider`—in `base.py` alongside shared data structures `BuildArtifact` and `DeploymentResult`. This design isolates AWS-specific logic in `aws.py`, which implements `AWSS3Provider`, `AWSECSDeployer`, and `AWSLambdaDeployer` with full provisioning responsibility: ECR repositories, IAM execution roles, CloudWatch log groups, and Docker image builds. The uniform interface allows the parent `services` module to orchestrate cloud-backed workflows without coupling to AWS SDK details.

With a fan-in of 1 and fan-out of 0, this module sits at a dependency leaf—its sole collaborator `services` consumes the eight exported symbols to drive storage uploads and deployment operations. The abstraction boundary is tight: `zip_build_with_deps` is the only helper function exposed beyond the provider classes, suggesting a deliberate constraint on the public surface. The AWS implementations handle side effects (boto3 calls, subprocess Docker builds) entirely within this module, preventing leakage of cloud SDK concerns upstream.

For the complete file inventory and per-file purpose statements, see the **Codebase Guide** entry for `services/cloud`.

_Domain hint: `Cloud infrastructure / deployment orchestration`_

## Responsibility

Provides a cloud provider abstraction layer with concrete AWS implementations for storage and container/function deployment. `base.py` defines the abstract interfaces (`CloudStorageProvider`, `CloudDeploymentProvider`) and shared data structures (`BuildArtifact`, `DeploymentResult`), while `aws.py` implements those interfaces for S3 storage, ECS Fargate container deployments, and Lambda function deployments — including auto-provisioning of ECR repositories, IAM roles, CloudWatch log groups, and Docker image builds. This module is consumed by the parent `services` module, which uses it to orchestrate cloud-backed workflows through a uniform provider interface.

## At a glance

| Dimension | Value |
|---|---|
| Files | 3 |
| Public surface | 8 symbol(s) |
| Collaborators | 1 |
| Fan-in | 1 module(s) |
| Fan-out | 0 module(s) |

## Public surface

- `BuildArtifact`
- `DeploymentResult`
- `CloudStorageProvider`
- `CloudDeploymentProvider`
- `AWSS3Provider`
- `AWSECSDeployer`
- `AWSLambdaDeployer`
- `zip_build_with_deps`

## Depended on by

_Modules that import from this one. Edits here ripple into each of them._

- [`services`](./services.md)

## Files in this module

| File | Purpose | Exports |
|---|---|---|
| `services/cloud/__init__.py` | This file serves as the package initializer for the cloud services module, exposing cloud provide… | `base`, `aws` |
| `services/cloud/aws.py` | This file provides AWS cloud service implementations for S3 storage, ECS Fargate container deploy… | `AWSS3Provider`, `AWSECSDeployer`, `AWSLambdaDeployer`, … (+1) |
| `services/cloud/base.py` | Defines abstract base classes and data structures for cloud service providers, establishing a uni… | `BuildArtifact`, `DeploymentResult`, `CloudStorageProvider`, … (+1) |


---

**Related surfaces.** [Codebase Guide entry](../../guide/modules/services__cloud.md) · [LLD overview](../index.md) · [HLD Components](../../hld/components.md)
