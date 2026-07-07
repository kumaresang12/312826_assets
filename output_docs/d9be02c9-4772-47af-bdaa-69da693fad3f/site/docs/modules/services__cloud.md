# Module — `services/cloud`

_Domain hint: `Cloud infrastructure provisioning and application deployment (storage + container/serverless)`_

## Responsibility

Provides cloud provider abstractions and concrete implementations for storage and deployment operations. The `base` module defines abstract interfaces (`CloudStorageProvider`, `CloudDeploymentProvider`) and result dataclasses (`BuildArtifact`, `DeploymentResult`), while `aws` supplies AWS-specific implementations for S3 storage, ECS Fargate container deployment, and Lambda serverless deployment — handling resource provisioning (ECR, IAM, CloudWatch), Docker image build/push, and FastAPI Lambda packaging. Consumed by the top-level `services` module to expose unified cloud capabilities to the rest of the application.

## Public surface

- `BuildArtifact`
- `DeploymentResult`
- `CloudStorageProvider`
- `CloudDeploymentProvider`
- `AWSS3Provider`
- `AWSECSDeployer`
- `AWSLambdaDeployer`
- `zip_build_with_deps`

## Collaborators

- `services`

## Files in this module

| File | Purpose | Exports |
|---|---|---|
| `services/cloud/__init__.py` | This file serves as the package initializer for the cloud services module. It aggregates and expo… | — |
| `services/cloud/aws.py` | This file provides AWS cloud service implementations for S3 storage, ECS Fargate container deploy… | `AWSS3Provider`, `AWSECSDeployer`, `AWSLambdaDeployer`, … (+1) |
| `services/cloud/base.py` | Defines abstract base classes and data structures for cloud service providers, establishing a com… | `BuildArtifact`, `DeploymentResult`, `CloudStorageProvider`, … (+1) |

---

See also: [Modules index](index.md) — every module in this run.
