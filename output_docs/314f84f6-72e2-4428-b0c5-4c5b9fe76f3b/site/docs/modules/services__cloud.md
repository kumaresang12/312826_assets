# Module — `services/cloud`

_Domain hint: `Cloud infrastructure / deployment orchestration`_

## Responsibility

Provides a cloud provider abstraction layer with concrete AWS implementations for storage and container/function deployment. `base.py` defines the abstract interfaces (`CloudStorageProvider`, `CloudDeploymentProvider`) and shared data structures (`BuildArtifact`, `DeploymentResult`), while `aws.py` implements those interfaces for S3 storage, ECS Fargate container deployments, and Lambda function deployments — including auto-provisioning of ECR repositories, IAM roles, CloudWatch log groups, and Docker image builds. This module is consumed by the parent `services` module, which uses it to orchestrate cloud-backed workflows through a uniform provider interface.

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
| `services/cloud/__init__.py` | This file serves as the package initializer for the cloud services module, exposing cloud provide… | `base`, `aws` |
| `services/cloud/aws.py` | This file provides AWS cloud service implementations for S3 storage, ECS Fargate container deploy… | `AWSS3Provider`, `AWSECSDeployer`, `AWSLambdaDeployer`, … (+1) |
| `services/cloud/base.py` | Defines abstract base classes and data structures for cloud service providers, establishing a uni… | `BuildArtifact`, `DeploymentResult`, `CloudStorageProvider`, … (+1) |

---

See also: [Modules index](index.md) — every module in this run.
