# Static Code Analysis

Generated at: 2026-05-12T13:00:00.234Z

## Symbol Graph

_No entries found._

## Dependency Graph

### Item 1

- **File:** agent.py

#### Imports

- typing
- operator
- time
- pathlib
- botocore.config
- langchain_aws
- langchain_core.messages
- langgraph.graph
- config

### Item 2

- **File:** app.py

#### Imports

- contextlib
- fastapi
- fastapi.middleware.cors
- fastapi.responses
- pydantic
- typing
- pathlib
- re
- csv
- io
- agent
- config
- services.builder
- services.deployer
- services.cloud.aws
- services.gitlab_pusher
- openpyxl
- docx
- pypdf
- uvicorn

### Item 3

- **File:** config.py

#### Imports

- os
- dotenv
- boto3

### Item 4

- **File:** services/builder.py

#### Imports

- json
- os
- re
- shutil
- zipfile
- datetime
- pathlib
- typing
- uuid
- json_repair
- agent
- services.cloud.aws
- services.cloud.base
- services.gitlab_pusher
- fastapi
- fastapi.middleware.cors
- fastapi.responses
- src.routes
- mangum
- src.main

### Item 5

- **File:** services/deployer.py

#### Imports

- os
- tempfile
- datetime
- typing
- services.cloud.base
- shutil

### Item 6

- **File:** services/gitlab_pusher.py

#### Imports

- os
- time
- typing
- requests

### Item 7

- **File:** services/__init__.py

#### Imports

_No entries found._

### Item 8

- **File:** services/cloud/aws.py

#### Imports

- json
- os
- re
- subprocess
- tempfile
- time
- zipfile
- datetime
- typing
- uuid
- boto3
- botocore.config
- botocore.exceptions
- services.cloud.base
- io
- shutil
- sys
- urllib.request
- urllib.error

### Item 9

- **File:** services/cloud/base.py

#### Imports

- abc
- dataclasses
- typing

### Item 10

- **File:** services/cloud/__init__.py

#### Imports

- services.cloud.base
- services.cloud.aws

## Api Catalog

### Item 1

- **Method:** GET

- **Path:** /agents

- **Source:** app.py

### Item 2

- **Method:** GET

- **Path:** /api/health

- **Source:** app.py

### Item 3

- **Method:** GET

- **Path:** /api/agents

- **Source:** app.py

### Item 4

- **Method:** POST

- **Path:** /api/query

- **Source:** app.py

### Item 5

- **Method:** POST

- **Path:** /api/build

- **Source:** app.py

### Item 6

- **Method:** GET

- **Path:** /api/builds

- **Source:** app.py

### Item 7

- **Method:** POST

- **Path:** /api/deploy

- **Source:** app.py

### Item 8

- **Method:** GET

- **Path:** /api/builds/{build_path:path}/presigned

- **Source:** app.py

### Item 9

- **Method:** GET

- **Path:** /api/deploy/{deployment_id}/status

- **Source:** app.py

### Item 10

- **Method:** POST

- **Path:** /api/deploy/rollback

- **Source:** app.py

### Item 11

- **Method:** GET

- **Path:** /api/health

- **Source:** services/builder.py

## Entity Candidates

- AWSECSDeployer
- AWSLambdaDeployer
- AWSS3Provider
- Agent
- AgentState
- BuildArtifact
- BuildResponse
- BuilderService
- CloudDeploymentProvider
- CloudStorageProvider
- Config
- DeployRequest
- DeployResponse
- DeployerService
- DeploymentResult
- GitLabPusher
- QueryResponse

## Sql Usage

### Item 1

- **File:** agent.py

- **Snippet:** from typing import TypedDict, Annotated, List

### Item 2

- **File:** agent.py

- **Snippet:** from pathlib import Path

### Item 3

- **File:** agent.py

- **Snippet:** from botocore.config import Config as BotoConfig

### Item 4

- **File:** agent.py

- **Snippet:** from langchain_aws import ChatBedrock

### Item 5

- **File:** agent.py

- **Snippet:** from langchain_core.messages import HumanMessage, SystemMessage

### Item 6

- **File:** agent.py

- **Snippet:** from langgraph.graph import StateGraph, END

### Item 7

- **File:** agent.py

- **Snippet:** from config import Config

### Item 8

- **File:** agent.py

- **Snippet:** """Auto-discover and load all .md files from the agents folder."""

### Item 9

- **File:** agent.py

- **Snippet:** f"{', '.join(Agent._agent_persona_cache.keys())}"

### Item 10

- **File:** agent.py

- **Snippet:** f"Available: {', '.join(Agent._agent_persona_cache.keys())}"

### Item 11

- **File:** app.py

- **Snippet:** from contextlib import asynccontextmanager

### Item 12

- **File:** app.py

- **Snippet:** from fastapi import FastAPI, HTTPException, UploadFile, File, Form

### Item 13

- **File:** app.py

- **Snippet:** from fastapi.middleware.cors import CORSMiddleware

### Item 14

- **File:** app.py

- **Snippet:** from fastapi.responses import FileResponse

### Item 15

- **File:** app.py

- **Snippet:** from pydantic import BaseModel, field_validator

### Item 16

- **File:** app.py

- **Snippet:** from typing import Optional, List, Tuple

### Item 17

- **File:** app.py

- **Snippet:** from pathlib import Path

### Item 18

- **File:** app.py

- **Snippet:** from agent import Agent

### Item 19

- **File:** app.py

- **Snippet:** from config import Config

### Item 20

- **File:** app.py

- **Snippet:** from services.builder import BuilderService

### Item 21

- **File:** app.py

- **Snippet:** from services.deployer import DeployerService

### Item 22

- **File:** app.py

- **Snippet:** from services.cloud.aws import AWSS3Provider, AWSECSDeployer, AWSLambdaDeployer

### Item 23

- **File:** app.py

- **Snippet:** from services.gitlab_pusher import GitLabPusher

### Item 24

- **File:** app.py

- **Snippet:** print(f"  Available personas: {', '.join(loaded)}")

### Item 25

- **File:** app.py

- **Snippet:** raise ValueError(f"environment must be one of: {', '.join(sorted(allowed))}")

### Item 26

- **File:** app.py

- **Snippet:** """Generate application code from product requirements and upload build to S3.

### Item 27

- **File:** app.py

- **Snippet:** """Deploy a build from S3 to the target container service (ECS).

### Item 28

- **File:** app.py

- **Snippet:** """Build a combined instructions string from non-empty optional fields."""

### Item 29

- **File:** app.py

- **Snippet:** return "\n".join(lines)

### Item 30

- **File:** app.py

- **Snippet:** return "\n\n".join(parts), count

### Item 31

- **File:** config.py

- **Snippet:** from dotenv import load_dotenv

### Item 32

- **File:** services/builder.py

- **Snippet:** """Builder service — generates application code from product requirements and uploads to cloud storage."""

### Item 33

- **File:** services/builder.py

- **Snippet:** from datetime import datetime, timezone

### Item 34

- **File:** services/builder.py

- **Snippet:** from pathlib import Path

### Item 35

- **File:** services/builder.py

- **Snippet:** from typing import Optional

### Item 36

- **File:** services/builder.py

- **Snippet:** from uuid import uuid4

### Item 37

- **File:** services/builder.py

- **Snippet:** from json_repair import repair_json

### Item 38

- **File:** services/builder.py

- **Snippet:** from agent import Agent

### Item 39

- **File:** services/builder.py

- **Snippet:** from services.cloud.aws import zip_build_with_deps

### Item 40

- **File:** services/builder.py

- **Snippet:** from services.cloud.base import CloudStorageProvider

### Item 41

- **File:** services/builder.py

- **Snippet:** from services.gitlab_pusher import GitLabPusher

### Item 42

- **File:** services/builder.py

- **Snippet:** r"\b(delete|destroy|drop|remove|wipe|purge|nuke)\b.*\b(database|db|table|schema|infra|infrastructure|server|cluster|vpc|subnet|bucket|stack)\b",

### Item 43

- **File:** services/builder.py

- **Snippet:** "Destructive infrastructure operations (delete/destroy database, infra, etc.) are not allowed.",

### Item 44

- **File:** services/builder.py

- **Snippet:** Example: "Customers: create, view list, view detail, edit, delete, search by name/email, filter by status"

### Item 45

- **File:** services/builder.py

- **Snippet:** - Extract ALL business entities from the input — do not skip any

### Item 46

- **File:** services/builder.py

- **Snippet:** - If the input is vague, infer reasonable entities and fields from the business domain

### Item 47

- **File:** services/builder.py

- **Snippet:** from fastapi import FastAPI

### Item 48

- **File:** services/builder.py

- **Snippet:** from fastapi.middleware.cors import CORSMiddleware

### Item 49

- **File:** services/builder.py

- **Snippet:** from fastapi.responses import HTMLResponse

### Item 50

- **File:** services/builder.py

- **Snippet:** from pathlib import Path

### Item 51

- **File:** services/builder.py

- **Snippet:** from src.routes import api

### Item 52

- **File:** services/deployer.py

- **Snippet:** """Deployer service — downloads builds from cloud storage and deploys to container services."""

### Item 53

- **File:** services/deployer.py

- **Snippet:** from datetime import datetime, timezone

### Item 54

- **File:** services/deployer.py

- **Snippet:** from typing import Optional

### Item 55

- **File:** services/deployer.py

- **Snippet:** from services.cloud.base import CloudDeploymentProvider, CloudStorageProvider, DeploymentResult

### Item 56

- **File:** services/deployer.py

- **Snippet:** """Orchestrates build download from storage and deployment to container services."""

### Item 57

- **File:** services/deployer.py

- **Snippet:** storage_provider: Cloud storage provider to download builds from.

### Item 58

- **File:** services/deployer.py

- **Snippet:** """Deploy a build from cloud storage.

### Item 59

- **File:** services/deployer.py

- **Snippet:** deployment_id: The deployment ID returned from deploy_build.

### Item 60

- **File:** services/gitlab_pusher.py

- **Snippet:** from typing import Optional

### Item 61

- **File:** services/gitlab_pusher.py

- **Snippet:** full_path = os.path.join(root, fname)

### Item 62

- **File:** services/gitlab_pusher.py

- **Snippet:** # Get list of existing files to choose create vs update

### Item 63

- **File:** services/gitlab_pusher.py

- **Snippet:** existing_files.update(item["path"] for item in tree_resp.json() if item["type"] == "blob")

### Item 64

- **File:** services/gitlab_pusher.py

- **Snippet:** action["action"] = "update" if action["file_path"] in existing_files else "create"

### Item 65

- **File:** services/cloud/aws.py

- **Snippet:** from datetime import datetime, timezone

### Item 66

- **File:** services/cloud/aws.py

- **Snippet:** from typing import Optional

### Item 67

- **File:** services/cloud/aws.py

- **Snippet:** from uuid import uuid4

### Item 68

- **File:** services/cloud/aws.py

- **Snippet:** from botocore.config import Config as BotoConfig

### Item 69

- **File:** services/cloud/aws.py

- **Snippet:** from botocore.exceptions import ClientError

### Item 70

- **File:** services/cloud/aws.py

- **Snippet:** from services.cloud.base import (

### Item 71

- **File:** services/cloud/aws.py

- **Snippet:** src = os.path.join(build_path, item)

### Item 72

- **File:** services/cloud/aws.py

- **Snippet:** dst = os.path.join(staging, item)

### Item 73

- **File:** services/cloud/aws.py

- **Snippet:** req_file = os.path.join(staging, "requirements.txt")

### Item 74

- **File:** services/cloud/aws.py

- **Snippet:** print(f"    Installing packages from requirements.txt...")

### Item 75

- **File:** services/cloud/aws.py

- **Snippet:** fpath = os.path.join(root, fname)

### Item 76

- **File:** services/cloud/aws.py

- **Snippet:** local_path = os.path.join(root, filename)

### Item 77

- **File:** services/cloud/aws.py

- **Snippet:** local_path = os.path.join(local_dir, relative)

### Item 78

- **File:** services/cloud/aws.py

- **Snippet:** Subsequent deploys update the existing service with a new task definition revision.

### Item 79

- **File:** services/cloud/aws.py

- **Snippet:** # Derive service_name and ecr_repo from cluster/task_family if not provided

### Item 80

- **File:** services/cloud/aws.py

- **Snippet:** Description="Allows ECS tasks to pull images from ECR and write logs",

### Item 81

- **File:** services/cloud/aws.py

- **Snippet:** # Derive repo name from the ECR URI path component, or use task_family

### Item 82

- **File:** services/cloud/aws.py

- **Snippet:** # Build URI from account+region embedded in ECR domain pattern

### Item 83

- **File:** services/cloud/aws.py

- **Snippet:** # ── 7. Create or update ECS service ───────────────────────────

### Item 84

- **File:** services/cloud/aws.py

- **Snippet:** message=f"Rolled back from revision {current_rev} to {current_rev - 1}",

### Item 85

- **File:** services/cloud/base.py

- **Snippet:** from abc import ABC, abstractmethod

### Item 86

- **File:** services/cloud/base.py

- **Snippet:** from dataclasses import dataclass, field

### Item 87

- **File:** services/cloud/base.py

- **Snippet:** from typing import Optional

### Item 88

- **File:** services/cloud/base.py

- **Snippet:** """Download a remote directory from cloud storage.

### Item 89

- **File:** services/cloud/__init__.py

- **Snippet:** from services.cloud.base import CloudStorageProvider, CloudDeploymentProvider

### Item 90

- **File:** services/cloud/__init__.py

- **Snippet:** from services.cloud.aws import AWSS3Provider, AWSECSDeployer

## Event Producers Consumers

_No entries found._

## Architecture Layers

_No entries found._

## Key Modules

### Item 1

- **Module:** agent.py

- **Role:** other

- **Importance Score:** 1

#### Why Important

- Role: other
- Limited incoming dependencies
- Cross-feature or core scope

### Item 2

- **Module:** app.py

- **Role:** other

- **Importance Score:** 1

#### Why Important

- Role: other
- Limited incoming dependencies
- Cross-feature or core scope

### Item 3

- **Module:** services/builder.py

- **Role:** other

- **Importance Score:** 1

#### Why Important

- Role: other
- Limited incoming dependencies
- Cross-feature or core scope
- Contains HTTP integration

### Item 4

- **Module:** services/deployer.py

- **Role:** other

- **Importance Score:** 1

#### Why Important

- Role: other
- Limited incoming dependencies
- Cross-feature or core scope

### Item 5

- **Module:** services/gitlab_pusher.py

- **Role:** other

- **Importance Score:** 1

#### Why Important

- Role: other
- Limited incoming dependencies
- Cross-feature or core scope

### Item 6

- **Module:** services/__init__.py

- **Role:** other

- **Importance Score:** 1

#### Why Important

- Role: other
- Limited incoming dependencies
- Cross-feature or core scope

### Item 7

- **Module:** services/cloud/aws.py

- **Role:** other

- **Importance Score:** 1

#### Why Important

- Role: other
- Limited incoming dependencies
- Cross-feature or core scope

### Item 8

- **Module:** services/cloud/base.py

- **Role:** other

- **Importance Score:** 1

#### Why Important

- Role: other
- Limited incoming dependencies
- Cross-feature or core scope

### Item 9

- **Module:** services/cloud/__init__.py

- **Role:** other

- **Importance Score:** 1

#### Why Important

- Role: other
- Limited incoming dependencies
- Cross-feature or core scope

### Item 10

- **Module:** config.py

- **Role:** other

- **Importance Score:** -3

#### Why Important

- Role: other
- Limited incoming dependencies
- Cross-feature or core scope

## Dependency Hotspots

_No entries found._

## Architectural Patterns

### Item 1

- **Pattern:** feature-based structure

- **Detected:** No

#### Evidence

_No entries found._

- **Confidence:** low

### Item 2

- **Pattern:** service layer pattern

- **Detected:** No

#### Evidence

_No entries found._

- **Confidence:** low

### Item 3

- **Pattern:** guard/interceptor usage

- **Detected:** No

#### Evidence

_No entries found._

- **Confidence:** low

### Item 4

- **Pattern:** API abstraction layer

- **Detected:** No

#### Evidence

_No entries found._

- **Confidence:** low

### Item 5

- **Pattern:** mock-data pattern

- **Detected:** No

#### Evidence

_No entries found._

- **Confidence:** low

### Item 6

- **Pattern:** shared component reuse

- **Detected:** No

#### Evidence

_No entries found._

- **Confidence:** low

### Item 7

- **Pattern:** routing-driven navigation

- **Detected:** No

#### Evidence

_No entries found._

- **Confidence:** low

## Mock Vs Api Assessment

- **Classification:** unknown

### Mock Data Signals

_No entries found._

### Real Api Signals

_No entries found._

- **Notes:** No endpoint catalog confidently inferred from frontend-only evidence

## Code Quality Observations

### Item 1

- **Issue:** duplicate definitions by filename

- **Evidence:** __init__.py appears 2 times

- **Confidence:** medium

## Missing Or Weak Areas

### Item 1

- **Issue:** Service layer pattern not clearly detected

- **Why It Matters:** Without service orchestration boundaries, business logic may be scattered and harder to govern.

- **Confidence:** medium

- **Suggested Next Refinement:** Improve role inference for domain-specific orchestrator files and facades.

### Item 2

- **Issue:** Routing/navigation structure not clearly detected

- **Why It Matters:** Navigation control points are critical for feature boundaries and UX flow analysis.

- **Confidence:** medium

- **Suggested Next Refinement:** Expand routing detection to framework-specific route registration styles.

### Item 3

- **Issue:** Domain model layer is weak or not explicit

- **Why It Matters:** Weak domain representation reduces confidence in business-architecture mapping.

- **Confidence:** medium

- **Suggested Next Refinement:** Expand model detection to include view-model/state interfaces and schema objects.

## Confidence Notes

- **Overall:** medium

### Evidence Coverage

- **Files Analyzed:** 10

- **Key Modules:** 10

- **Hotspots:** 0

- **Api Signals:** 11

### Caveats

- Backend-focused evidence detected; presentation-layer insights may be limited

## Service Http Summary

_No entries found._

## Notable Snippets

_No entries found._

## Llm Module Annotations

### Item 1

- **Module:** agent.py

- **Business Purpose:** Defines the Agent entity and AgentState to represent autonomous agents that can execute queries and maintain state within the system.

### Item 2

- **Module:** app.py

- **Business Purpose:** Serves as the main application entry point, configuring Flask routes and orchestrating HTTP endpoints for agent queries, builds, and deployments.

### Item 3

- **Module:** services/builder.py

- **Business Purpose:** Implements the BuilderService to compile source code into BuildArtifacts and generate BuildResponses for deployment-ready packages.

### Item 4

- **Module:** services/deployer.py

- **Business Purpurpose:** Implements the deployment orchestration logic, routing DeployRequests to appropriate cloud providers (ECS, Lambda) and managing deployment lifecycle.

### Item 5

- **Module:** services/gitlab_pusher.py

- **Business Purpose:** Handles integration with GitLab to push build artifacts and deployment configurations to version control repositories.

### Item 6

- **Module:** services/__init__.py

- **Business Purpose:** Exposes service module exports for builder, deployer, and other service components.

### Item 7

- **Module:** services/cloud/aws.py

- **Business Purpose:** Implements AWS-specific cloud providers (AWSECSDeployer, AWSLambdaDeployer, AWSS3Provider) for deploying to ECS, Lambda, and storing artifacts in S3.

### Item 8

- **Module:** services/cloud/base.py

- **Business Purpose:** Defines abstract base classes (CloudDeploymentProvider, CloudStorageProvider) that establish the contract for cloud service implementations.

### Item 9

- **Module:** services/cloud/__init__.py

- **Business Purpose:** Exposes cloud provider implementations and base classes for use throughout the deployment system.

### Item 10

- **Module:** config.py

- **Business Purpose:** Centralizes configuration management, loading environment variables and settings required by agents, builders, and cloud providers.

- **Llm Architecture Summary:** This system is a cloud-native deployment platform that enables autonomous agents to build and deploy applications across AWS infrastructure (ECS, Lambda, S3). The architecture separates concerns into agent orchestration, build compilation, deployment routing, and pluggable cloud providers, with a REST API serving as the primary interface for queries and deployment requests.

## Llm Route Annotations

### Item 1

- **Route:** GET /agents

- **Purpose:** Retrieve a list of available AI agents that users can interact with.

### Item 2

- **Route:** GET /api/health

- **Purpose:** Check if the API service is running and operational.

### Item 3

- **Route:** GET /api/agents

- **Purpose:** Retrieve detailed information about all available AI agents in the system.

### Item 4

- **Route:** POST /api/query

- **Purpose:** Submit a question or request to an AI agent and receive a response.

### Item 5

- **Route:** POST /api/build

- **Purpose:** Initiate the creation of a new application build from source code.

### Item 6

- **Route:** GET /api/builds

- **Purpose:** View a list of all application builds that have been created.

### Item 7

- **Route:** POST /api/deploy

- **Purpose:** Deploy a built application to a production or staging environment.

### Item 8

- **Route:** GET /api/builds/{build_path:path}/presigned

- **Purpose:** Generate a temporary secure download link for accessing build artifacts.

### Item 9

- **Route:** GET /api/deploy/{deployment_id}/status

- **Purpose:** Check the current status and progress of an active deployment.

### Item 10

- **Route:** POST /api/deploy/rollback

- **Purpose:** Revert a deployed application to its previous version.

### Item 11

- **Route:** GET /api/health

- **Purpose:** Verify that the build service is healthy and ready to process requests.

## Llm Entity Relationships

### Item 1

- **From:** AWSECSDeployer

- **To:** CloudDeploymentProvider

- **Relationship:** belongs-to

### Item 2

- **From:** AWSLambdaDeployer

- **To:** CloudDeploymentProvider

- **Relationship:** belongs-to

### Item 3

- **From:** AWSS3Provider

- **To:** CloudStorageProvider

- **Relationship:** belongs-to

### Item 4

- **From:** Agent

- **To:** AgentState

- **Relationship:** owns

### Item 5

- **From:** BuilderService

- **To:** BuildArtifact

- **Relationship:** has-many

### Item 6

- **From:** BuilderService

- **To:** BuildResponse

- **Relationship:** owns

### Item 7

- **From:** BuildResponse

- **To:** BuildArtifact

- **Relationship:** references

### Item 8

- **From:** DeployerService

- **To:** CloudDeploymentProvider

- **Relationship:** references

### Item 9

- **From:** DeployerService

- **To:** DeployResponse

- **Relationship:** owns

### Item 10

- **From:** DeployerService

- **To:** DeploymentResult

- **Relationship:** has-many

### Item 11

- **From:** DeployRequest

- **To:** BuildArtifact

- **Relationship:** references

### Item 12

- **From:** DeployResponse

- **To:** DeploymentResult

- **Relationship:** references

### Item 13

- **From:** Agent

- **To:** BuilderService

- **Relationship:** references

### Item 14

- **From:** Agent

- **To:** DeployerService

- **Relationship:** references

### Item 15

- **From:** BuilderService

- **To:** Config

- **Relationship:** references

### Item 16

- **From:** DeployerService

- **To:** Config

- **Relationship:** references

### Item 17

- **From:** DeployerService

- **To:** CloudStorageProvider

- **Relationship:** references

## Llm Code Quality Insights

### Item 1

- **Area:** Service Layer Abstraction

- **Observation:** BuilderService lacks clear separation between orchestration logic and cloud provider implementations. AWSECSDeployer, AWSLambdaDeployer, and AWSS3Provider are tightly coupled without visible abstraction layer, making it difficult to add new deployment targets or test independently.

- **Severity:** high

- **Business Impact:** Increased time-to-market for new cloud providers; higher defect risk when modifying deployment logic; testing requires AWS infrastructure setup

### Item 2

- **Area:** Domain Model Clarity

- **Observation:** Weak domain model with entities like Agent, AgentState, BuildArtifact, and BuildResponse lacking clear responsibilities. No visible value objects, aggregates, or domain events. BuildRequest and Config appear to mix concerns.

- **Severity:** high

- **Business Impact:** Business logic scattered across layers; difficult to validate deployment workflows; increased risk of state inconsistencies in long-running deployments

### Item 3

- **Area:** Duplicate Module Definitions

- **Observation:** __init__.py appears 2 times across the codebase, indicating either namespace conflicts or improper package structure. This creates ambiguity in module resolution and import paths.

- **Severity:** medium

- **Business Impact:** Runtime import errors in production; developer confusion during onboarding; potential for loading wrong module versions

### Item 4

- **Area:** Provider Interface Consistency

- **Observation:** CloudDeploymentProvider and CloudStorageProvider interfaces exist but AWS implementations (AWSECSDeployer, AWSLambdaDeployer, AWSS3Provider) suggest inconsistent abstraction levels. No clear contract definition or adapter pattern visible.

- **Severity:** medium

- **Business Impact:** Difficult to implement multi-cloud strategy; vendor lock-in risk; higher maintenance burden for provider-specific workarounds

### Item 5

- **Area:** Routing and Navigation Structure

- **Observation:** No detected routing/navigation layer. With 11 APIs and multiple deployment targets, request routing logic likely embedded in controllers or service layer, creating tight coupling between endpoints and business logic.

- **Severity:** medium

- **Business Impact:** API changes require service layer modifications; difficult to implement cross-cutting concerns (logging, auth, rate-limiting); reduced API versioning flexibility

## Decorator Patterns

_No entries found._
