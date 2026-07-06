# Module — `services/cloud` (LLD)

The `services/cloud` module consolidates cloud provider abstractions and AWS-specific implementations for storage and deployment workflows. It exports eight symbols—`CloudStorageProvider` and `CloudDeploymentProvider` interfaces from `base.py`, concrete AWS adapters (`AWSS3Provider`, `AWSECSDeployer`, `AWSLambdaDeployer`) from `aws.py`, plus the result envelopes `BuildArtifact` and `DeploymentResult` and a utility function `zip_build_with_deps`. This public surface serves a single upstream collaborator, the `services` package, which re-exports these capabilities to the rest of the application, making `services/cloud` a classic leaf module with fan-out of zero.

The AWS implementations handle provisioning complexity—ECR repository creation, IAM role wiring, CloudWatch log groups—and orchestrate Docker image builds for ECS or Lambda packaging for serverless FastAPI deployments. Because all three files are non-degraded and the module declares no further dependencies, the boundary between portable abstractions and vendor-specific logic remains crisp. The fan-in of one confirms that cloud operations funnel through a single composition point upstream, reducing the risk of scattered infrastructure calls across the codebase.

For a file-by-file breakdown of `base.py`, `aws.py`, and `__init__.py`—including protocol definitions, Boto3 integration points, and error-handling patterns—consult the Codebase Guide entry for `services/cloud`.

_Domain hint: `Cloud infrastructure provisioning and application deployment (storage + container/serverless)`_

## Responsibility

Provides cloud provider abstractions and concrete implementations for storage and deployment operations. The `base` module defines abstract interfaces (`CloudStorageProvider`, `CloudDeploymentProvider`) and result dataclasses (`BuildArtifact`, `DeploymentResult`), while `aws` supplies AWS-specific implementations for S3 storage, ECS Fargate container deployment, and Lambda serverless deployment — handling resource provisioning (ECR, IAM, CloudWatch), Docker image build/push, and FastAPI Lambda packaging. Consumed by the top-level `services` module to expose unified cloud capabilities to the rest of the application.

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
| `services/cloud/__init__.py` | This file serves as the package initializer for the cloud services module. It aggregates and expo… | — |
| `services/cloud/aws.py` | This file provides AWS cloud service implementations for S3 storage, ECS Fargate container deploy… | `AWSS3Provider`, `AWSECSDeployer`, `AWSLambdaDeployer`, … (+1) |
| `services/cloud/base.py` | Defines abstract base classes and data structures for cloud service providers, establishing a com… | `BuildArtifact`, `DeploymentResult`, `CloudStorageProvider`, … (+1) |


---

**Related surfaces.** [Codebase Guide entry](../../guide/modules/services__cloud.md) · [LLD overview](../index.md) · [HLD Components](../../hld/components.md)
