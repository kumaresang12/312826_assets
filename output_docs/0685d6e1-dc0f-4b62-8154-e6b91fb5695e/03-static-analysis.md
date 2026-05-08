# Static Code Analysis

Generated at: 2026-05-08T12:00:05.866Z

## Symbol Graph

_No entries found._

## Dependency Graph

### Item 1

- **File:** agent.py

#### Imports

_No entries found._

### Item 2

- **File:** app.py

#### Imports

_No entries found._

### Item 3

- **File:** config.py

#### Imports

_No entries found._

### Item 4

- **File:** services/builder.py

#### Imports

_No entries found._

### Item 5

- **File:** services/deployer.py

#### Imports

_No entries found._

### Item 6

- **File:** services/gitlab_pusher.py

#### Imports

_No entries found._

### Item 7

- **File:** services/__init__.py

#### Imports

_No entries found._

### Item 8

- **File:** services/cloud/aws.py

#### Imports

_No entries found._

### Item 9

- **File:** services/cloud/base.py

#### Imports

_No entries found._

### Item 10

- **File:** services/cloud/__init__.py

#### Imports

_No entries found._

## Api Catalog

_No entries found._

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

- **Api Signals:** 0

### Caveats

- API inference depends on explicit HTTP usage patterns in code
- Backend-focused evidence detected; presentation-layer insights may be limited

## Service Http Summary

_No entries found._

## Notable Snippets

_No entries found._
