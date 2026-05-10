# Selected Result

Generated at: 2026-05-10T14:28:18.658Z

## Documentation

- **Summary:** This content management platform enables teams to streamline build, deployment, and application lifecycle management across AWS infrastructure. The system provides core capabilities including build creation and deployment automation, blog post and content management, agent browsing, and media library administration, supporting both authenticated users and guest access. Key technical components include AWS ECS and Lambda deployers, S3 storage integration, and automated CI/CD workflows with rollback functionality. The platform is designed to reduce deployment complexity and improve operational efficiency for teams managing containerized applications.

### Sections

#### Item 1

- **Title:** Executive Summary

- **Body:** This content management platform enables teams to streamline build, deployment, and application lifecycle management across AWS infrastructure. The system provides core capabilities including build creation and deployment automation, blog post and content management, agent browsing, and media library administration, supporting both authenticated users and guest access. Key technical components include AWS ECS and Lambda deployers, S3 storage integration, and automated CI/CD workflows with rollback functionality. The platform is designed to reduce deployment complexity and improve operational efficiency for teams managing containerized applications.

Repository: C:\Users\KANNAN~1.PUN\AppData\Local\Temp\a2a-repo-4jgzql
Generated from repository analysis using static code patterns and inferred semantics.

#### Item 2

- **Title:** Actors

- **Body:** - Authenticated user
- Guest user

#### Item 3

- **Title:** Business Capabilities

- **Body:** - Agent Operations
- Agent State Operations
- Awsecsdeployer Operations
- Awslambda Deployer Operations
- Awss3provider Operations
- Browse Agents Operations
- Browse Blog Operations
- Browse Builds Operations
- Build Artifact Operations
- Build Response Operations
- Cloud Deployment Operations
- Cloud Storage Operations
- Content Management
- Create Build Operations
- Create Deploy Operations
- Deploy Request Operations
- Deploy Response Operations
- Deployer Operations
- Deployment Result Operations
- Document Management
- Download Files Operations
- Git Lab Operations
- Manage Media Operations
- Mark Notifications Operations
- Notifications & Preferences
- Query Response Operations
- Search & Discovery
- View Build Operations
- View Deploy Operations
- View Notifications Operations
- Workflow & Approvals

#### Item 4

- **Title:** Functional Workflows

- **Body:** ### Agent Operations
A user initiates agent operations activity. The system validates input and access context, executes business logic, and returns a user-facing outcome.

### Agent State Operations
A user initiates agent state operations activity. The system validates input and access context, executes business logic, and returns a user-facing outcome.

### Awsecsdeployer Operations
A user initiates awsecsdeployer operations activity. The system validates input and access context, executes business logic, and returns a user-facing outcome.

### Awslambda Deployer Operations
A user initiates awslambda deployer operations activity. The system validates input and access context, executes business logic, and returns a user-facing outcome.

### Awss3provider Operations
A user initiates awss3provider operations activity. The system validates input and access context, executes business logic, and returns a user-facing outcome.

### Browse Agents Operations
A user initiates browse agents operations activity. The system validates input and access context, executes business logic, and returns a user-facing outcome.

#### Item 5

- **Title:** Business Rules

- **Body:** - Content or entity status directly controls visibility and accessibility to users.

#### Item 6

- **Title:** System Interactions

- **Body:** The platform coordinates user-facing features through API and component layers. Inferred interaction patterns follow standard web application design with frontend-to-service communication.

| Area | Observation |
| --- | --- |
| API Endpoints Detected | 11 |
| State Transitions Observed | 5 |
| Domain Entity Candidates | 17 |
| Component Files | 0 |
| Service Files | 0 |

#### Item 7

- **Title:** Assumptions and Open Questions

- **Body:** - Static analysis infers intent from naming patterns and structural evidence; runtime behavior may differ.
- Some routes or API-like constructs may originate from frontend navigation rather than backend services.
- Actor roles are inferred from evidence and may not capture all possible system users.
- Business capabilities are derived from keywords and patterns; manual review is recommended to validate domain accuracy.

#### Item 8

- **Title:** Gap Analysis

- **Body:** - **Runtime flow validation gap**: Zero runtime flows inferred despite 11 API endpoints and 12 documented capabilities suggests missing execution path analysis; actual user workflows and error handling sequences are not validated against code
- **Medium confidence capability coverage**: 17 capabilities flagged with medium confidence indicates ~142% of documented capabilities lack strong code evidence; documentation may overstate implemented features or code implementation is incomplete/fragmented
- **Entity-to-capability mapping unclear**: 17 domain entities exist but relationship to 12 documented capabilities is not established; gaps likely exist in CRUD operations, state transitions, or cross-entity workflows that aren't documented

#### Item 9

- **Title:** Technical Appendix

- **Body:** ### Functional Module Overview
# Functional Module Overview

## Module Catalog

| Module | Primary Function | Key Entities |
|--------|------------------|--------------|
| **agent.py** | Agent lifecycle and state management | Agent, AgentState |
| **app.py** | API gateway and HTTP request routing | FastAPI application, CORS middleware |
| **config.py** | Environment and AWS credential configuration | Config, boto3 credentials |
| **services/builder.py** | Build artifact creation and packaging | BuilderService, file operations |
| **services/deployer.py** | Deployment orchestration to AWS targets | AWSECSDeployer, AWSLambdaDeployer |
| **services/gitlab_pusher.py** | GitLab repository integration | GitLab API client, push operations |
| **services/cloud/aws.py** | AWS infrastructure provisioning | ECS, Lambda, S3 providers |
| **services/cloud/base.py** | Cloud provider abstraction layer | Base interfaces for cloud operations |

---

## Collective Capability

This system provides **agent-based application deployment automation** with the following workflow:

1. **Agent Management** — Tracks agent entities and their operational states
2. **API Interface** — Exposes REST endpoints for agent queries and health checks
3. **Build Pipeline** — Compiles and packages application artifacts
4. **Source Control Integration** — Pushes built artifacts to GitLab repositories
5. **Cloud Deployment** — Orchestrates deployment to AWS ECS and Lambda services
6. **Configuration Management** — Manages environment variables and AWS credentials

---

## Major Functional Areas

- **Agent Operations** — State tracking and lifecycle management
- **HTTP API Layer** — Request routing and response handling (GET /agents, /api/health)
- **Build & Package** — Artifact creation with file compression and organization
- **Deployment Services** — Multi-target deployment (ECS, Lambda) with state progression (ACTIVE → DEPLOYING → FAILED)
- **Cloud Infrastructure** — AWS service abstraction for compute and storage
- **Repository Integration** — GitLab push operations for source control

### Architecture Layers
No architecture layer decomposition provided by static analysis.

### Module Catalog
**agent.py**

This module acts as other with an estimated architectural importance score of 1. Its function aligns with agent operations. Evidence: Role: other; Limited incoming dependencies; Cross-feature or core scope.

**app.py**

This module acts as other with an estimated architectural importance score of 1. Evidence: Role: other; Limited incoming dependencies; Cross-feature or core scope.

**services/builder.py**

This module acts as other with an estimated architectural importance score of 1. Evidence: Role: other; Limited incoming dependencies; Cross-feature or core scope; Contains HTTP integration.

**services/deployer.py**

This module acts as other with an estimated architectural importance score of 1. Its function aligns with services deployer operations. Evidence: Role: other; Limited incoming dependencies; Cross-feature or core scope.

**services/gitlab_pusher.py**

This module acts as other with an estimated architectural importance score of 1. Its function aligns with services gitlab operations. Evidence: Role: other; Limited incoming dependencies; Cross-feature or core scope.

**services/__init__.py**

This module acts as other with an estimated architectural importance score of 1. Its function aligns with services init operations. Evidence: Role: other; Limited incoming dependencies; Cross-feature or core scope.

**services/cloud/aws.py**

This module acts as other with an estimated architectural importance score of 1. Its function aligns with services cloud operations. Evidence: Role: other; Limited incoming dependencies; Cross-feature or core scope.

**services/cloud/base.py**

This module acts as other with an estimated architectural importance score of 1. Its function aligns with services cloud operations. Evidence: Role: other; Limited incoming dependencies; Cross-feature or core scope.

**services/cloud/__init__.py**

This module acts as other with an estimated architectural importance score of 1. Its function aligns with services cloud operations. Evidence: Role: other; Limited incoming dependencies; Cross-feature or core scope.

**config.py**

This module acts as other with an estimated architectural importance score of -3. Evidence: Role: other; Limited incoming dependencies; Cross-feature or core scope.

### Dependency Hotspots
No dependency hotspots detected.

### API Endpoints
| Method | Path | Source |
| --- | --- | --- |
| GET | /agents | app.py |
| GET | /api/health | app.py |
| GET | /api/agents | app.py |
| POST | /api/query | app.py |
| POST | /api/build | app.py |
| GET | /api/builds | app.py |
| POST | /api/deploy | app.py |
| GET | /api/builds/{build_path:path}/presigned | app.py |
| GET | /api/deploy/{deployment_id}/status | app.py |
| POST | /api/deploy/rollback | app.py |
| GET | /api/health | services/builder.py |

### State Transitions
| State | Transition | Source |
| --- | --- | --- |
| ACTIVE | status assigned in services/cloud/aws.py | services/cloud/aws.py |
| ERROR | status assigned in services/cloud/aws.py | services/cloud/aws.py |
| No items yet. Add one above. | state assigned in services/builder.py | services/builder.py |
| FAILED | status assigned in services/deployer.py | services/deployer.py |
| DEPLOYING | status assigned in services/cloud/aws.py | services/cloud/aws.py |

### Components
No component files detected.

### Services
No service files detected.

### SQL / Data Usage
| File | Snippet |
| --- | --- |
| agent.py | from typing import TypedDict, Annotated, List |
| agent.py | from pathlib import Path |
| agent.py | from botocore.config import Config as BotoConfig |
| agent.py | from langchain_aws import ChatBedrock |
| agent.py | from langchain_core.messages import HumanMessage, SystemMessage |
| agent.py | from langgraph.graph import StateGraph, END |
| agent.py | from config import Config |
| agent.py | """Auto-discover and load all .md files from the agents folder.""" |
| agent.py | f"{', '.join(Agent._agent_persona_cache.keys())}" |
| agent.py | f"Available: {', '.join(Agent._agent_persona_cache.keys())}" |
| app.py | from contextlib import asynccontextmanager |
| app.py | from fastapi import FastAPI, HTTPException, UploadFile, File, Form |
| app.py | from fastapi.middleware.cors import CORSMiddleware |
| app.py | from fastapi.responses import FileResponse |
| app.py | from pydantic import BaseModel, field_validator |
| app.py | from typing import Optional, List, Tuple |
| app.py | from pathlib import Path |
| app.py | from agent import Agent |
| app.py | from config import Config |
| app.py | from services.builder import BuilderService |
| app.py | from services.deployer import DeployerService |
| app.py | from services.cloud.aws import AWSS3Provider, AWSECSDeployer, AWSLambdaDeployer |
| app.py | from services.gitlab_pusher import GitLabPusher |
| app.py | print(f"  Available personas: {', '.join(loaded)}") |
| app.py | raise ValueError(f"environment must be one of: {', '.join(sorted(allowed))}") |
| app.py | """Generate application code from product requirements and upload build to S3. |
| app.py | """Deploy a build from S3 to the target container service (ECS). |
| app.py | """Build a combined instructions string from non-empty optional fields.""" |
| app.py | return "\n".join(lines) |
| app.py | return "\n\n".join(parts), count |
| config.py | from dotenv import load_dotenv |
| services/builder.py | """Builder service — generates application code from product requirements and uploads to cloud storage.""" |
| services/builder.py | from datetime import datetime, timezone |
| services/builder.py | from pathlib import Path |
| services/builder.py | from typing import Optional |
| services/builder.py | from uuid import uuid4 |
| services/builder.py | from json_repair import repair_json |
| services/builder.py | from agent import Agent |
| services/builder.py | from services.cloud.aws import zip_build_with_deps |
| services/builder.py | from services.cloud.base import CloudStorageProvider |
| services/builder.py | from services.gitlab_pusher import GitLabPusher |
| services/builder.py | r"\b(delete\|destroy\|drop\|remove\|wipe\|purge\|nuke)\b.*\b(database\|db\|table\|schema\|infra\|infrastructure\|server\|cluster\|vpc\|subnet\|bucket\|stack)\b", |
| services/builder.py | "Destructive infrastructure operations (delete/destroy database, infra, etc.) are not allowed.", |
| services/builder.py | Example: "Customers: create, view list, view detail, edit, delete, search by name/email, filter by status" |
| services/builder.py | - Extract ALL business entities from the input — do not skip any |
| services/builder.py | - If the input is vague, infer reasonable entities and fields from the business domain |
| services/builder.py | from fastapi import FastAPI |
| services/builder.py | from fastapi.middleware.cors import CORSMiddleware |
| services/builder.py | from fastapi.responses import HTMLResponse |
| services/builder.py | from pathlib import Path |
| services/builder.py | from src.routes import api |
| services/deployer.py | """Deployer service — downloads builds from cloud storage and deploys to container services.""" |
| services/deployer.py | from datetime import datetime, timezone |
| services/deployer.py | from typing import Optional |
| services/deployer.py | from services.cloud.base import CloudDeploymentProvider, CloudStorageProvider, DeploymentResult |
| services/deployer.py | """Orchestrates build download from storage and deployment to container services.""" |
| services/deployer.py | storage_provider: Cloud storage provider to download builds from. |
| services/deployer.py | """Deploy a build from cloud storage. |
| services/deployer.py | deployment_id: The deployment ID returned from deploy_build. |
| services/gitlab_pusher.py | from typing import Optional |
| services/gitlab_pusher.py | full_path = os.path.join(root, fname) |
| services/gitlab_pusher.py | # Get list of existing files to choose create vs update |
| services/gitlab_pusher.py | existing_files.update(item["path"] for item in tree_resp.json() if item["type"] == "blob") |
| services/gitlab_pusher.py | action["action"] = "update" if action["file_path"] in existing_files else "create" |
| services/cloud/aws.py | from datetime import datetime, timezone |
| services/cloud/aws.py | from typing import Optional |
| services/cloud/aws.py | from uuid import uuid4 |
| services/cloud/aws.py | from botocore.config import Config as BotoConfig |
| services/cloud/aws.py | from botocore.exceptions import ClientError |
| services/cloud/aws.py | from services.cloud.base import ( |
| services/cloud/aws.py | src = os.path.join(build_path, item) |
| services/cloud/aws.py | dst = os.path.join(staging, item) |
| services/cloud/aws.py | req_file = os.path.join(staging, "requirements.txt") |
| services/cloud/aws.py | print(f"    Installing packages from requirements.txt...") |
| services/cloud/aws.py | fpath = os.path.join(root, fname) |
| services/cloud/aws.py | local_path = os.path.join(root, filename) |
| services/cloud/aws.py | local_path = os.path.join(local_dir, relative) |
| services/cloud/aws.py | Subsequent deploys update the existing service with a new task definition revision. |
| services/cloud/aws.py | # Derive service_name and ecr_repo from cluster/task_family if not provided |
| services/cloud/aws.py | Description="Allows ECS tasks to pull images from ECR and write logs", |
| services/cloud/aws.py | # Derive repo name from the ECR URI path component, or use task_family |
| services/cloud/aws.py | # Build URI from account+region embedded in ECR domain pattern |
| services/cloud/aws.py | # ── 7. Create or update ECS service ─────────────────────────── |
| services/cloud/aws.py | message=f"Rolled back from revision {current_rev} to {current_rev - 1}", |
| services/cloud/base.py | from abc import ABC, abstractmethod |
| services/cloud/base.py | from dataclasses import dataclass, field |
| services/cloud/base.py | from typing import Optional |
| services/cloud/base.py | """Download a remote directory from cloud storage. |
| services/cloud/__init__.py | from services.cloud.base import CloudStorageProvider, CloudDeploymentProvider |
| services/cloud/__init__.py | from services.cloud.aws import AWSS3Provider, AWSECSDeployer |

### Entity Candidates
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

- **Documentation Markdown:** # Functional Specification

This content management platform enables teams to streamline build, deployment, and application lifecycle management across AWS infrastructure. The system provides core capabilities including build creation and deployment automation, blog post and content management, agent browsing, and media library administration, supporting both authenticated users and guest access. Key technical components include AWS ECS and Lambda deployers, S3 storage integration, and automated CI/CD workflows with rollback functionality. The platform is designed to reduce deployment complexity and improve operational efficiency for teams managing containerized applications.

## Executive Summary
This content management platform enables teams to streamline build, deployment, and application lifecycle management across AWS infrastructure. The system provides core capabilities including build creation and deployment automation, blog post and content management, agent browsing, and media library administration, supporting both authenticated users and guest access. Key technical components include AWS ECS and Lambda deployers, S3 storage integration, and automated CI/CD workflows with rollback functionality. The platform is designed to reduce deployment complexity and improve operational efficiency for teams managing containerized applications.

Repository: C:\Users\KANNAN~1.PUN\AppData\Local\Temp\a2a-repo-4jgzql
Generated from repository analysis using static code patterns and inferred semantics.

## Actors
- Authenticated user
- Guest user

## Business Capabilities
- Agent Operations
- Agent State Operations
- Awsecsdeployer Operations
- Awslambda Deployer Operations
- Awss3provider Operations
- Browse Agents Operations
- Browse Blog Operations
- Browse Builds Operations
- Build Artifact Operations
- Build Response Operations
- Cloud Deployment Operations
- Cloud Storage Operations
- Content Management
- Create Build Operations
- Create Deploy Operations
- Deploy Request Operations
- Deploy Response Operations
- Deployer Operations
- Deployment Result Operations
- Document Management
- Download Files Operations
- Git Lab Operations
- Manage Media Operations
- Mark Notifications Operations
- Notifications & Preferences
- Query Response Operations
- Search & Discovery
- View Build Operations
- View Deploy Operations
- View Notifications Operations
- Workflow & Approvals

## Functional Workflows
### Agent Operations
A user initiates agent operations activity. The system validates input and access context, executes business logic, and returns a user-facing outcome.

### Agent State Operations
A user initiates agent state operations activity. The system validates input and access context, executes business logic, and returns a user-facing outcome.

### Awsecsdeployer Operations
A user initiates awsecsdeployer operations activity. The system validates input and access context, executes business logic, and returns a user-facing outcome.

### Awslambda Deployer Operations
A user initiates awslambda deployer operations activity. The system validates input and access context, executes business logic, and returns a user-facing outcome.

### Awss3provider Operations
A user initiates awss3provider operations activity. The system validates input and access context, executes business logic, and returns a user-facing outcome.

### Browse Agents Operations
A user initiates browse agents operations activity. The system validates input and access context, executes business logic, and returns a user-facing outcome.

## Business Rules
- Content or entity status directly controls visibility and accessibility to users.

## System Interactions
The platform coordinates user-facing features through API and component layers. Inferred interaction patterns follow standard web application design with frontend-to-service communication.

| Area | Observation |
| --- | --- |
| API Endpoints Detected | 11 |
| State Transitions Observed | 5 |
| Domain Entity Candidates | 17 |
| Component Files | 0 |
| Service Files | 0 |

## Assumptions and Open Questions
- Static analysis infers intent from naming patterns and structural evidence; runtime behavior may differ.
- Some routes or API-like constructs may originate from frontend navigation rather than backend services.
- Actor roles are inferred from evidence and may not capture all possible system users.
- Business capabilities are derived from keywords and patterns; manual review is recommended to validate domain accuracy.

## Gap Analysis
- **Runtime flow validation gap**: Zero runtime flows inferred despite 11 API endpoints and 12 documented capabilities suggests missing execution path analysis; actual user workflows and error handling sequences are not validated against code
- **Medium confidence capability coverage**: 17 capabilities flagged with medium confidence indicates ~142% of documented capabilities lack strong code evidence; documentation may overstate implemented features or code implementation is incomplete/fragmented
- **Entity-to-capability mapping unclear**: 17 domain entities exist but relationship to 12 documented capabilities is not established; gaps likely exist in CRUD operations, state transitions, or cross-entity workflows that aren't documented

## Technical Appendix
### Functional Module Overview
# Functional Module Overview

## Module Catalog

| Module | Primary Function | Key Entities |
|--------|------------------|--------------|
| **agent.py** | Agent lifecycle and state management | Agent, AgentState |
| **app.py** | API gateway and HTTP request routing | FastAPI application, CORS middleware |
| **config.py** | Environment and AWS credential configuration | Config, boto3 credentials |
| **services/builder.py** | Build artifact creation and packaging | BuilderService, file operations |
| **services/deployer.py** | Deployment orchestration to AWS targets | AWSECSDeployer, AWSLambdaDeployer |
| **services/gitlab_pusher.py** | GitLab repository integration | GitLab API client, push operations |
| **services/cloud/aws.py** | AWS infrastructure provisioning | ECS, Lambda, S3 providers |
| **services/cloud/base.py** | Cloud provider abstraction layer | Base interfaces for cloud operations |

---

## Collective Capability

This system provides **agent-based application deployment automation** with the following workflow:

1. **Agent Management** — Tracks agent entities and their operational states
2. **API Interface** — Exposes REST endpoints for agent queries and health checks
3. **Build Pipeline** — Compiles and packages application artifacts
4. **Source Control Integration** — Pushes built artifacts to GitLab repositories
5. **Cloud Deployment** — Orchestrates deployment to AWS ECS and Lambda services
6. **Configuration Management** — Manages environment variables and AWS credentials

---

## Major Functional Areas

- **Agent Operations** — State tracking and lifecycle management
- **HTTP API Layer** — Request routing and response handling (GET /agents, /api/health)
- **Build & Package** — Artifact creation with file compression and organization
- **Deployment Services** — Multi-target deployment (ECS, Lambda) with state progression (ACTIVE → DEPLOYING → FAILED)
- **Cloud Infrastructure** — AWS service abstraction for compute and storage
- **Repository Integration** — GitLab push operations for source control

### Architecture Layers
No architecture layer decomposition provided by static analysis.

### Module Catalog
**agent.py**

This module acts as other with an estimated architectural importance score of 1. Its function aligns with agent operations. Evidence: Role: other; Limited incoming dependencies; Cross-feature or core scope.

**app.py**

This module acts as other with an estimated architectural importance score of 1. Evidence: Role: other; Limited incoming dependencies; Cross-feature or core scope.

**services/builder.py**

This module acts as other with an estimated architectural importance score of 1. Evidence: Role: other; Limited incoming dependencies; Cross-feature or core scope; Contains HTTP integration.

**services/deployer.py**

This module acts as other with an estimated architectural importance score of 1. Its function aligns with services deployer operations. Evidence: Role: other; Limited incoming dependencies; Cross-feature or core scope.

**services/gitlab_pusher.py**

This module acts as other with an estimated architectural importance score of 1. Its function aligns with services gitlab operations. Evidence: Role: other; Limited incoming dependencies; Cross-feature or core scope.

**services/__init__.py**

This module acts as other with an estimated architectural importance score of 1. Its function aligns with services init operations. Evidence: Role: other; Limited incoming dependencies; Cross-feature or core scope.

**services/cloud/aws.py**

This module acts as other with an estimated architectural importance score of 1. Its function aligns with services cloud operations. Evidence: Role: other; Limited incoming dependencies; Cross-feature or core scope.

**services/cloud/base.py**

This module acts as other with an estimated architectural importance score of 1. Its function aligns with services cloud operations. Evidence: Role: other; Limited incoming dependencies; Cross-feature or core scope.

**services/cloud/__init__.py**

This module acts as other with an estimated architectural importance score of 1. Its function aligns with services cloud operations. Evidence: Role: other; Limited incoming dependencies; Cross-feature or core scope.

**config.py**

This module acts as other with an estimated architectural importance score of -3. Evidence: Role: other; Limited incoming dependencies; Cross-feature or core scope.

### Dependency Hotspots
No dependency hotspots detected.

### API Endpoints
| Method | Path | Source |
| --- | --- | --- |
| GET | /agents | app.py |
| GET | /api/health | app.py |
| GET | /api/agents | app.py |
| POST | /api/query | app.py |
| POST | /api/build | app.py |
| GET | /api/builds | app.py |
| POST | /api/deploy | app.py |
| GET | /api/builds/{build_path:path}/presigned | app.py |
| GET | /api/deploy/{deployment_id}/status | app.py |
| POST | /api/deploy/rollback | app.py |
| GET | /api/health | services/builder.py |

### State Transitions
| State | Transition | Source |
| --- | --- | --- |
| ACTIVE | status assigned in services/cloud/aws.py | services/cloud/aws.py |
| ERROR | status assigned in services/cloud/aws.py | services/cloud/aws.py |
| No items yet. Add one above. | state assigned in services/builder.py | services/builder.py |
| FAILED | status assigned in services/deployer.py | services/deployer.py |
| DEPLOYING | status assigned in services/cloud/aws.py | services/cloud/aws.py |

### Components
No component files detected.

### Services
No service files detected.

### SQL / Data Usage
| File | Snippet |
| --- | --- |
| agent.py | from typing import TypedDict, Annotated, List |
| agent.py | from pathlib import Path |
| agent.py | from botocore.config import Config as BotoConfig |
| agent.py | from langchain_aws import ChatBedrock |
| agent.py | from langchain_core.messages import HumanMessage, SystemMessage |
| agent.py | from langgraph.graph import StateGraph, END |
| agent.py | from config import Config |
| agent.py | """Auto-discover and load all .md files from the agents folder.""" |
| agent.py | f"{', '.join(Agent._agent_persona_cache.keys())}" |
| agent.py | f"Available: {', '.join(Agent._agent_persona_cache.keys())}" |
| app.py | from contextlib import asynccontextmanager |
| app.py | from fastapi import FastAPI, HTTPException, UploadFile, File, Form |
| app.py | from fastapi.middleware.cors import CORSMiddleware |
| app.py | from fastapi.responses import FileResponse |
| app.py | from pydantic import BaseModel, field_validator |
| app.py | from typing import Optional, List, Tuple |
| app.py | from pathlib import Path |
| app.py | from agent import Agent |
| app.py | from config import Config |
| app.py | from services.builder import BuilderService |
| app.py | from services.deployer import DeployerService |
| app.py | from services.cloud.aws import AWSS3Provider, AWSECSDeployer, AWSLambdaDeployer |
| app.py | from services.gitlab_pusher import GitLabPusher |
| app.py | print(f"  Available personas: {', '.join(loaded)}") |
| app.py | raise ValueError(f"environment must be one of: {', '.join(sorted(allowed))}") |
| app.py | """Generate application code from product requirements and upload build to S3. |
| app.py | """Deploy a build from S3 to the target container service (ECS). |
| app.py | """Build a combined instructions string from non-empty optional fields.""" |
| app.py | return "\n".join(lines) |
| app.py | return "\n\n".join(parts), count |
| config.py | from dotenv import load_dotenv |
| services/builder.py | """Builder service — generates application code from product requirements and uploads to cloud storage.""" |
| services/builder.py | from datetime import datetime, timezone |
| services/builder.py | from pathlib import Path |
| services/builder.py | from typing import Optional |
| services/builder.py | from uuid import uuid4 |
| services/builder.py | from json_repair import repair_json |
| services/builder.py | from agent import Agent |
| services/builder.py | from services.cloud.aws import zip_build_with_deps |
| services/builder.py | from services.cloud.base import CloudStorageProvider |
| services/builder.py | from services.gitlab_pusher import GitLabPusher |
| services/builder.py | r"\b(delete\|destroy\|drop\|remove\|wipe\|purge\|nuke)\b.*\b(database\|db\|table\|schema\|infra\|infrastructure\|server\|cluster\|vpc\|subnet\|bucket\|stack)\b", |
| services/builder.py | "Destructive infrastructure operations (delete/destroy database, infra, etc.) are not allowed.", |
| services/builder.py | Example: "Customers: create, view list, view detail, edit, delete, search by name/email, filter by status" |
| services/builder.py | - Extract ALL business entities from the input — do not skip any |
| services/builder.py | - If the input is vague, infer reasonable entities and fields from the business domain |
| services/builder.py | from fastapi import FastAPI |
| services/builder.py | from fastapi.middleware.cors import CORSMiddleware |
| services/builder.py | from fastapi.responses import HTMLResponse |
| services/builder.py | from pathlib import Path |
| services/builder.py | from src.routes import api |
| services/deployer.py | """Deployer service — downloads builds from cloud storage and deploys to container services.""" |
| services/deployer.py | from datetime import datetime, timezone |
| services/deployer.py | from typing import Optional |
| services/deployer.py | from services.cloud.base import CloudDeploymentProvider, CloudStorageProvider, DeploymentResult |
| services/deployer.py | """Orchestrates build download from storage and deployment to container services.""" |
| services/deployer.py | storage_provider: Cloud storage provider to download builds from. |
| services/deployer.py | """Deploy a build from cloud storage. |
| services/deployer.py | deployment_id: The deployment ID returned from deploy_build. |
| services/gitlab_pusher.py | from typing import Optional |
| services/gitlab_pusher.py | full_path = os.path.join(root, fname) |
| services/gitlab_pusher.py | # Get list of existing files to choose create vs update |
| services/gitlab_pusher.py | existing_files.update(item["path"] for item in tree_resp.json() if item["type"] == "blob") |
| services/gitlab_pusher.py | action["action"] = "update" if action["file_path"] in existing_files else "create" |
| services/cloud/aws.py | from datetime import datetime, timezone |
| services/cloud/aws.py | from typing import Optional |
| services/cloud/aws.py | from uuid import uuid4 |
| services/cloud/aws.py | from botocore.config import Config as BotoConfig |
| services/cloud/aws.py | from botocore.exceptions import ClientError |
| services/cloud/aws.py | from services.cloud.base import ( |
| services/cloud/aws.py | src = os.path.join(build_path, item) |
| services/cloud/aws.py | dst = os.path.join(staging, item) |
| services/cloud/aws.py | req_file = os.path.join(staging, "requirements.txt") |
| services/cloud/aws.py | print(f"    Installing packages from requirements.txt...") |
| services/cloud/aws.py | fpath = os.path.join(root, fname) |
| services/cloud/aws.py | local_path = os.path.join(root, filename) |
| services/cloud/aws.py | local_path = os.path.join(local_dir, relative) |
| services/cloud/aws.py | Subsequent deploys update the existing service with a new task definition revision. |
| services/cloud/aws.py | # Derive service_name and ecr_repo from cluster/task_family if not provided |
| services/cloud/aws.py | Description="Allows ECS tasks to pull images from ECR and write logs", |
| services/cloud/aws.py | # Derive repo name from the ECR URI path component, or use task_family |
| services/cloud/aws.py | # Build URI from account+region embedded in ECR domain pattern |
| services/cloud/aws.py | # ── 7. Create or update ECS service ─────────────────────────── |
| services/cloud/aws.py | message=f"Rolled back from revision {current_rev} to {current_rev - 1}", |
| services/cloud/base.py | from abc import ABC, abstractmethod |
| services/cloud/base.py | from dataclasses import dataclass, field |
| services/cloud/base.py | from typing import Optional |
| services/cloud/base.py | """Download a remote directory from cloud storage. |
| services/cloud/__init__.py | from services.cloud.base import CloudStorageProvider, CloudDeploymentProvider |
| services/cloud/__init__.py | from services.cloud.aws import AWSS3Provider, AWSECSDeployer |

### Entity Candidates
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

## Technical Appendix

### Static Analysis

#### Symbol Graph

_No entries found._

#### Dependency Graph

##### Item 1

- **File:** agent.py

###### Imports

- typing
- operator
- time
- pathlib
- botocore.config
- langchain_aws
- langchain_core.messages
- langgraph.graph
- config

##### Item 2

- **File:** app.py

###### Imports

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

##### Item 3

- **File:** config.py

###### Imports

- os
- dotenv
- boto3

##### Item 4

- **File:** services/builder.py

###### Imports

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

##### Item 5

- **File:** services/deployer.py

###### Imports

- os
- tempfile
- datetime
- typing
- services.cloud.base
- shutil

##### Item 6

- **File:** services/gitlab_pusher.py

###### Imports

- os
- time
- typing
- requests

##### Item 7

- **File:** services/__init__.py

###### Imports

_No entries found._

##### Item 8

- **File:** services/cloud/aws.py

###### Imports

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

##### Item 9

- **File:** services/cloud/base.py

###### Imports

- abc
- dataclasses
- typing

##### Item 10

- **File:** services/cloud/__init__.py

###### Imports

- services.cloud.base
- services.cloud.aws

#### Api Catalog

##### Item 1

- **Method:** GET

- **Path:** /agents

- **Source:** app.py

##### Item 2

- **Method:** GET

- **Path:** /api/health

- **Source:** app.py

##### Item 3

- **Method:** GET

- **Path:** /api/agents

- **Source:** app.py

##### Item 4

- **Method:** POST

- **Path:** /api/query

- **Source:** app.py

##### Item 5

- **Method:** POST

- **Path:** /api/build

- **Source:** app.py

##### Item 6

- **Method:** GET

- **Path:** /api/builds

- **Source:** app.py

##### Item 7

- **Method:** POST

- **Path:** /api/deploy

- **Source:** app.py

##### Item 8

- **Method:** GET

- **Path:** /api/builds/{build_path:path}/presigned

- **Source:** app.py

##### Item 9

- **Method:** GET

- **Path:** /api/deploy/{deployment_id}/status

- **Source:** app.py

##### Item 10

- **Method:** POST

- **Path:** /api/deploy/rollback

- **Source:** app.py

##### Item 11

- **Method:** GET

- **Path:** /api/health

- **Source:** services/builder.py

#### Entity Candidates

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

#### Sql Usage

##### Item 1

- **File:** agent.py

- **Snippet:** from typing import TypedDict, Annotated, List

##### Item 2

- **File:** agent.py

- **Snippet:** from pathlib import Path

##### Item 3

- **File:** agent.py

- **Snippet:** from botocore.config import Config as BotoConfig

##### Item 4

- **File:** agent.py

- **Snippet:** from langchain_aws import ChatBedrock

##### Item 5

- **File:** agent.py

- **Snippet:** from langchain_core.messages import HumanMessage, SystemMessage

##### Item 6

- **File:** agent.py

- **Snippet:** from langgraph.graph import StateGraph, END

##### Item 7

- **File:** agent.py

- **Snippet:** from config import Config

##### Item 8

- **File:** agent.py

- **Snippet:** """Auto-discover and load all .md files from the agents folder."""

##### Item 9

- **File:** agent.py

- **Snippet:** f"{', '.join(Agent._agent_persona_cache.keys())}"

##### Item 10

- **File:** agent.py

- **Snippet:** f"Available: {', '.join(Agent._agent_persona_cache.keys())}"

##### Item 11

- **File:** app.py

- **Snippet:** from contextlib import asynccontextmanager

##### Item 12

- **File:** app.py

- **Snippet:** from fastapi import FastAPI, HTTPException, UploadFile, File, Form

##### Item 13

- **File:** app.py

- **Snippet:** from fastapi.middleware.cors import CORSMiddleware

##### Item 14

- **File:** app.py

- **Snippet:** from fastapi.responses import FileResponse

##### Item 15

- **File:** app.py

- **Snippet:** from pydantic import BaseModel, field_validator

##### Item 16

- **File:** app.py

- **Snippet:** from typing import Optional, List, Tuple

##### Item 17

- **File:** app.py

- **Snippet:** from pathlib import Path

##### Item 18

- **File:** app.py

- **Snippet:** from agent import Agent

##### Item 19

- **File:** app.py

- **Snippet:** from config import Config

##### Item 20

- **File:** app.py

- **Snippet:** from services.builder import BuilderService

##### Item 21

- **File:** app.py

- **Snippet:** from services.deployer import DeployerService

##### Item 22

- **File:** app.py

- **Snippet:** from services.cloud.aws import AWSS3Provider, AWSECSDeployer, AWSLambdaDeployer

##### Item 23

- **File:** app.py

- **Snippet:** from services.gitlab_pusher import GitLabPusher

##### Item 24

- **File:** app.py

- **Snippet:** print(f"  Available personas: {', '.join(loaded)}")

##### Item 25

- **File:** app.py

- **Snippet:** raise ValueError(f"environment must be one of: {', '.join(sorted(allowed))}")

##### Item 26

- **File:** app.py

- **Snippet:** """Generate application code from product requirements and upload build to S3.

##### Item 27

- **File:** app.py

- **Snippet:** """Deploy a build from S3 to the target container service (ECS).

##### Item 28

- **File:** app.py

- **Snippet:** """Build a combined instructions string from non-empty optional fields."""

##### Item 29

- **File:** app.py

- **Snippet:** return "\n".join(lines)

##### Item 30

- **File:** app.py

- **Snippet:** return "\n\n".join(parts), count

##### Item 31

- **File:** config.py

- **Snippet:** from dotenv import load_dotenv

##### Item 32

- **File:** services/builder.py

- **Snippet:** """Builder service — generates application code from product requirements and uploads to cloud storage."""

##### Item 33

- **File:** services/builder.py

- **Snippet:** from datetime import datetime, timezone

##### Item 34

- **File:** services/builder.py

- **Snippet:** from pathlib import Path

##### Item 35

- **File:** services/builder.py

- **Snippet:** from typing import Optional

##### Item 36

- **File:** services/builder.py

- **Snippet:** from uuid import uuid4

##### Item 37

- **File:** services/builder.py

- **Snippet:** from json_repair import repair_json

##### Item 38

- **File:** services/builder.py

- **Snippet:** from agent import Agent

##### Item 39

- **File:** services/builder.py

- **Snippet:** from services.cloud.aws import zip_build_with_deps

##### Item 40

- **File:** services/builder.py

- **Snippet:** from services.cloud.base import CloudStorageProvider

##### Item 41

- **File:** services/builder.py

- **Snippet:** from services.gitlab_pusher import GitLabPusher

##### Item 42

- **File:** services/builder.py

- **Snippet:** r"\b(delete|destroy|drop|remove|wipe|purge|nuke)\b.*\b(database|db|table|schema|infra|infrastructure|server|cluster|vpc|subnet|bucket|stack)\b",

##### Item 43

- **File:** services/builder.py

- **Snippet:** "Destructive infrastructure operations (delete/destroy database, infra, etc.) are not allowed.",

##### Item 44

- **File:** services/builder.py

- **Snippet:** Example: "Customers: create, view list, view detail, edit, delete, search by name/email, filter by status"

##### Item 45

- **File:** services/builder.py

- **Snippet:** - Extract ALL business entities from the input — do not skip any

##### Item 46

- **File:** services/builder.py

- **Snippet:** - If the input is vague, infer reasonable entities and fields from the business domain

##### Item 47

- **File:** services/builder.py

- **Snippet:** from fastapi import FastAPI

##### Item 48

- **File:** services/builder.py

- **Snippet:** from fastapi.middleware.cors import CORSMiddleware

##### Item 49

- **File:** services/builder.py

- **Snippet:** from fastapi.responses import HTMLResponse

##### Item 50

- **File:** services/builder.py

- **Snippet:** from pathlib import Path

##### Item 51

- **File:** services/builder.py

- **Snippet:** from src.routes import api

##### Item 52

- **File:** services/deployer.py

- **Snippet:** """Deployer service — downloads builds from cloud storage and deploys to container services."""

##### Item 53

- **File:** services/deployer.py

- **Snippet:** from datetime import datetime, timezone

##### Item 54

- **File:** services/deployer.py

- **Snippet:** from typing import Optional

##### Item 55

- **File:** services/deployer.py

- **Snippet:** from services.cloud.base import CloudDeploymentProvider, CloudStorageProvider, DeploymentResult

##### Item 56

- **File:** services/deployer.py

- **Snippet:** """Orchestrates build download from storage and deployment to container services."""

##### Item 57

- **File:** services/deployer.py

- **Snippet:** storage_provider: Cloud storage provider to download builds from.

##### Item 58

- **File:** services/deployer.py

- **Snippet:** """Deploy a build from cloud storage.

##### Item 59

- **File:** services/deployer.py

- **Snippet:** deployment_id: The deployment ID returned from deploy_build.

##### Item 60

- **File:** services/gitlab_pusher.py

- **Snippet:** from typing import Optional

##### Item 61

- **File:** services/gitlab_pusher.py

- **Snippet:** full_path = os.path.join(root, fname)

##### Item 62

- **File:** services/gitlab_pusher.py

- **Snippet:** # Get list of existing files to choose create vs update

##### Item 63

- **File:** services/gitlab_pusher.py

- **Snippet:** existing_files.update(item["path"] for item in tree_resp.json() if item["type"] == "blob")

##### Item 64

- **File:** services/gitlab_pusher.py

- **Snippet:** action["action"] = "update" if action["file_path"] in existing_files else "create"

##### Item 65

- **File:** services/cloud/aws.py

- **Snippet:** from datetime import datetime, timezone

##### Item 66

- **File:** services/cloud/aws.py

- **Snippet:** from typing import Optional

##### Item 67

- **File:** services/cloud/aws.py

- **Snippet:** from uuid import uuid4

##### Item 68

- **File:** services/cloud/aws.py

- **Snippet:** from botocore.config import Config as BotoConfig

##### Item 69

- **File:** services/cloud/aws.py

- **Snippet:** from botocore.exceptions import ClientError

##### Item 70

- **File:** services/cloud/aws.py

- **Snippet:** from services.cloud.base import (

##### Item 71

- **File:** services/cloud/aws.py

- **Snippet:** src = os.path.join(build_path, item)

##### Item 72

- **File:** services/cloud/aws.py

- **Snippet:** dst = os.path.join(staging, item)

##### Item 73

- **File:** services/cloud/aws.py

- **Snippet:** req_file = os.path.join(staging, "requirements.txt")

##### Item 74

- **File:** services/cloud/aws.py

- **Snippet:** print(f"    Installing packages from requirements.txt...")

##### Item 75

- **File:** services/cloud/aws.py

- **Snippet:** fpath = os.path.join(root, fname)

##### Item 76

- **File:** services/cloud/aws.py

- **Snippet:** local_path = os.path.join(root, filename)

##### Item 77

- **File:** services/cloud/aws.py

- **Snippet:** local_path = os.path.join(local_dir, relative)

##### Item 78

- **File:** services/cloud/aws.py

- **Snippet:** Subsequent deploys update the existing service with a new task definition revision.

##### Item 79

- **File:** services/cloud/aws.py

- **Snippet:** # Derive service_name and ecr_repo from cluster/task_family if not provided

##### Item 80

- **File:** services/cloud/aws.py

- **Snippet:** Description="Allows ECS tasks to pull images from ECR and write logs",

##### Item 81

- **File:** services/cloud/aws.py

- **Snippet:** # Derive repo name from the ECR URI path component, or use task_family

##### Item 82

- **File:** services/cloud/aws.py

- **Snippet:** # Build URI from account+region embedded in ECR domain pattern

##### Item 83

- **File:** services/cloud/aws.py

- **Snippet:** # ── 7. Create or update ECS service ───────────────────────────

##### Item 84

- **File:** services/cloud/aws.py

- **Snippet:** message=f"Rolled back from revision {current_rev} to {current_rev - 1}",

##### Item 85

- **File:** services/cloud/base.py

- **Snippet:** from abc import ABC, abstractmethod

##### Item 86

- **File:** services/cloud/base.py

- **Snippet:** from dataclasses import dataclass, field

##### Item 87

- **File:** services/cloud/base.py

- **Snippet:** from typing import Optional

##### Item 88

- **File:** services/cloud/base.py

- **Snippet:** """Download a remote directory from cloud storage.

##### Item 89

- **File:** services/cloud/__init__.py

- **Snippet:** from services.cloud.base import CloudStorageProvider, CloudDeploymentProvider

##### Item 90

- **File:** services/cloud/__init__.py

- **Snippet:** from services.cloud.aws import AWSS3Provider, AWSECSDeployer

#### Event Producers Consumers

_No entries found._

#### Architecture Layers

_No entries found._

#### Key Modules

##### Item 1

- **Module:** agent.py

- **Role:** other

- **Importance Score:** 1

###### Why Important

- Role: other
- Limited incoming dependencies
- Cross-feature or core scope

##### Item 2

- **Module:** app.py

- **Role:** other

- **Importance Score:** 1

###### Why Important

- Role: other
- Limited incoming dependencies
- Cross-feature or core scope

##### Item 3

- **Module:** services/builder.py

- **Role:** other

- **Importance Score:** 1

###### Why Important

- Role: other
- Limited incoming dependencies
- Cross-feature or core scope
- Contains HTTP integration

##### Item 4

- **Module:** services/deployer.py

- **Role:** other

- **Importance Score:** 1

###### Why Important

- Role: other
- Limited incoming dependencies
- Cross-feature or core scope

##### Item 5

- **Module:** services/gitlab_pusher.py

- **Role:** other

- **Importance Score:** 1

###### Why Important

- Role: other
- Limited incoming dependencies
- Cross-feature or core scope

##### Item 6

- **Module:** services/__init__.py

- **Role:** other

- **Importance Score:** 1

###### Why Important

- Role: other
- Limited incoming dependencies
- Cross-feature or core scope

##### Item 7

- **Module:** services/cloud/aws.py

- **Role:** other

- **Importance Score:** 1

###### Why Important

- Role: other
- Limited incoming dependencies
- Cross-feature or core scope

##### Item 8

- **Module:** services/cloud/base.py

- **Role:** other

- **Importance Score:** 1

###### Why Important

- Role: other
- Limited incoming dependencies
- Cross-feature or core scope

##### Item 9

- **Module:** services/cloud/__init__.py

- **Role:** other

- **Importance Score:** 1

###### Why Important

- Role: other
- Limited incoming dependencies
- Cross-feature or core scope

##### Item 10

- **Module:** config.py

- **Role:** other

- **Importance Score:** -3

###### Why Important

- Role: other
- Limited incoming dependencies
- Cross-feature or core scope

#### Dependency Hotspots

_No entries found._

#### Architectural Patterns

##### Item 1

- **Pattern:** feature-based structure

- **Detected:** No

###### Evidence

_No entries found._

- **Confidence:** low

##### Item 2

- **Pattern:** service layer pattern

- **Detected:** No

###### Evidence

_No entries found._

- **Confidence:** low

##### Item 3

- **Pattern:** guard/interceptor usage

- **Detected:** No

###### Evidence

_No entries found._

- **Confidence:** low

##### Item 4

- **Pattern:** API abstraction layer

- **Detected:** No

###### Evidence

_No entries found._

- **Confidence:** low

##### Item 5

- **Pattern:** mock-data pattern

- **Detected:** No

###### Evidence

_No entries found._

- **Confidence:** low

##### Item 6

- **Pattern:** shared component reuse

- **Detected:** No

###### Evidence

_No entries found._

- **Confidence:** low

##### Item 7

- **Pattern:** routing-driven navigation

- **Detected:** No

###### Evidence

_No entries found._

- **Confidence:** low

#### Mock Vs Api Assessment

- **Classification:** unknown

##### Mock Data Signals

_No entries found._

##### Real Api Signals

_No entries found._

- **Notes:** No endpoint catalog confidently inferred from frontend-only evidence

#### Code Quality Observations

##### Item 1

- **Issue:** duplicate definitions by filename

- **Evidence:** __init__.py appears 2 times

- **Confidence:** medium

#### Missing Or Weak Areas

##### Item 1

- **Issue:** Service layer pattern not clearly detected

- **Why It Matters:** Without service orchestration boundaries, business logic may be scattered and harder to govern.

- **Confidence:** medium

- **Suggested Next Refinement:** Improve role inference for domain-specific orchestrator files and facades.

##### Item 2

- **Issue:** Routing/navigation structure not clearly detected

- **Why It Matters:** Navigation control points are critical for feature boundaries and UX flow analysis.

- **Confidence:** medium

- **Suggested Next Refinement:** Expand routing detection to framework-specific route registration styles.

##### Item 3

- **Issue:** Domain model layer is weak or not explicit

- **Why It Matters:** Weak domain representation reduces confidence in business-architecture mapping.

- **Confidence:** medium

- **Suggested Next Refinement:** Expand model detection to include view-model/state interfaces and schema objects.

#### Confidence Notes

- **Overall:** medium

##### Evidence Coverage

- **Files Analyzed:** 10

- **Key Modules:** 10

- **Hotspots:** 0

- **Api Signals:** 11

##### Caveats

- Backend-focused evidence detected; presentation-layer insights may be limited

#### Service Http Summary

_No entries found._

#### Notable Snippets

_No entries found._

#### Llm Module Annotations

##### Item 1

- **Module:** agent.py

- **Business Purpose:** Defines the Agent entity and AgentState to represent autonomous agents that can execute queries and maintain execution state.

##### Item 2

- **Module:** app.py

- **Business Purpose:** Implements the REST API endpoints that expose agent querying, build management, and deployment capabilities to clients.

##### Item 3

- **Module:** services/builder.py

- **Business Purpose:** Orchestrates the build process by compiling source code into BuildArtifacts and managing build lifecycle and responses.

##### Item 4

- **Module:** services/deployer.py

- **Business Purpose:** Manages deployment operations by coordinating with cloud providers (ECS, Lambda) to deploy built artifacts to cloud infrastructure.

##### Item 5

- **Module:** services/gitlab_pusher.py

- **Business Purpose:** Handles integration with GitLab to push build artifacts and deployment configurations to version control.

##### Item 6

- **Module:** services/__init__.py

- **Business Purpose:** Exports service layer components for use by other modules.

##### Item 7

- **Module:** services/cloud/aws.py

- **Business Purpose:** Implements AWS-specific cloud deployment providers for ECS and Lambda to enable deployment to AWS services.

##### Item 8

- **Module:** services/cloud/base.py

- **Business Purpose:** Defines abstract base classes for CloudDeploymentProvider and CloudStorageProvider to establish cloud integration contracts.

##### Item 9

- **Module:** services/cloud/__init__.py

- **Business Purpose:** Exports cloud provider implementations for use by deployment services.

##### Item 10

- **Module:** config.py

- **Business Purpose:** Centralizes configuration management for the application including environment variables and deployment settings.

- **Llm Architecture Summary:** This system is a cloud-native agent and build-deployment platform that exposes REST APIs for managing autonomous agents, building software artifacts, and deploying them to AWS infrastructure. The architecture separates concerns into API handling, business logic services (building and deployment), cloud provider abstractions, and configuration management, enabling flexible deployment across multiple cloud platforms.

#### Llm Route Annotations

##### Item 1

- **Route:** GET /agents

- **Purpose:** Retrieve a list of available AI agents that users can interact with.

##### Item 2

- **Route:** GET /api/health

- **Purpose:** Check if the API service is running and operational.

##### Item 3

- **Route:** GET /api/agents

- **Purpose:** Retrieve a list of available AI agents through the API.

##### Item 4

- **Route:** POST /api/query

- **Purpose:** Submit a question or request to an AI agent and receive a response.

##### Item 5

- **Route:** POST /api/build

- **Purpose:** Initiate the creation of a new application build from source code.

##### Item 6

- **Route:** GET /api/builds

- **Purpose:** View the history and status of all application builds.

##### Item 7

- **Route:** POST /api/deploy

- **Purpose:** Deploy a built application to a production or staging environment.

##### Item 8

- **Route:** GET /api/builds/{build_path:path}/presigned

- **Purpose:** Generate a temporary secure link to download or access a specific build artifact.

##### Item 9

- **Route:** GET /api/deploy/{deployment_id}/status

- **Purpose:** Check the current status and progress of an active deployment.

##### Item 10

- **Route:** POST /api/deploy/rollback

- **Purpose:** Revert a deployed application to a previous stable version.

##### Item 11

- **Route:** GET /api/health

- **Purpose:** Verify that the build service is healthy and ready to process build requests.

#### Llm Entity Relationships

##### Item 1

- **From:** AWSECSDeployer

- **To:** CloudDeploymentProvider

- **Relationship:** belongs-to

##### Item 2

- **From:** AWSLambdaDeployer

- **To:** CloudDeploymentProvider

- **Relationship:** belongs-to

##### Item 3

- **From:** AWSS3Provider

- **To:** CloudStorageProvider

- **Relationship:** belongs-to

##### Item 4

- **From:** Agent

- **To:** AgentState

- **Relationship:** owns

##### Item 5

- **From:** Agent

- **To:** Config

- **Relationship:** references

##### Item 6

- **From:** BuilderService

- **To:** BuildResponse

- **Relationship:** owns

##### Item 7

- **From:** BuilderService

- **To:** BuildArtifact

- **Relationship:** owns

##### Item 8

- **From:** BuildResponse

- **To:** BuildArtifact

- **Relationship:** references

##### Item 9

- **From:** DeployerService

- **To:** DeployRequest

- **Relationship:** references

##### Item 10

- **From:** DeployerService

- **To:** DeployResponse

- **Relationship:** owns

##### Item 11

- **From:** DeployerService

- **To:** CloudDeploymentProvider

- **Relationship:** references

##### Item 12

- **From:** DeployResponse

- **To:** DeploymentResult

- **Relationship:** owns

##### Item 13

- **From:** DeployRequest

- **To:** Config

- **Relationship:** references

##### Item 14

- **From:** Agent

- **To:** BuilderService

- **Relationship:** references

##### Item 15

- **From:** Agent

- **To:** DeployerService

- **Relationship:** references

##### Item 16

- **From:** Agent

- **To:** CloudStorageProvider

- **Relationship:** references

##### Item 17

- **From:** BuildArtifact

- **To:** CloudStorageProvider

- **Relationship:** references

#### Llm Code Quality Insights

##### Item 1

- **Area:** Service Layer Abstraction

- **Observation:** BuilderService, CloudDeploymentProvider, and CloudStorageProvider lack clear separation of concerns. Multiple deployer implementations (AWSECSDeployer, AWSLambdaDeployer) suggest service layer responsibilities are scattered across concrete implementations without a unified orchestration pattern.

- **Severity:** high

- **Business Impact:** Difficult to add new deployment targets or storage providers. Changes to deployment logic require modifications across multiple files. Testing and mocking become complex, increasing time-to-market for new cloud platforms.

##### Item 2

- **Area:** Domain Model Clarity

- **Observation:** Entities like Agent, AgentState, BuildArtifact, BuildResponse, and DeployRequest lack explicit domain boundaries. No clear distinction between value objects, aggregates, or domain events. Config appears to be a catch-all configuration object.

- **Severity:** high

- **Business Impact:** Business logic is implicit and scattered. Difficult to validate domain rules consistently. Risk of data inconsistency and state management bugs. Onboarding new developers requires reverse-engineering business intent from code.

##### Item 3

- **Area:** Duplicate Module Definitions

- **Observation:** __init__.py appears 2 times across the codebase, indicating either namespace conflicts or improper package structure. This creates ambiguity in module resolution and import paths.

- **Severity:** high

- **Business Impact:** Runtime import errors, circular dependencies, or silent module shadowing. Deployment failures in different environments. Difficult to maintain consistent behavior across environments.

##### Item 4

- **Area:** Missing Routing and Navigation Structure

- **Observation:** No detected routing layer, middleware, or request handling patterns. With 11 APIs and multiple deployer/provider implementations, request flow and endpoint mapping are unclear. No visible controller or handler layer.

- **Severity:** medium

- **Business Impact:** API contracts are implicit. Difficult to document and maintain API specifications. Risk of inconsistent error handling and response formats. Integration testing becomes manual and error-prone.

#### Decorator Patterns

_No entries found._

### Runtime Inference

#### Technical Sequence Flows

_No entries found._

#### State Transitions

##### Item 1

- **State:** ACTIVE

- **Transition:** status assigned in services/cloud/aws.py

- **Source:** services/cloud/aws.py

##### Item 2

- **State:** ERROR

- **Transition:** status assigned in services/cloud/aws.py

- **Source:** services/cloud/aws.py

##### Item 3

- **State:** No items yet. Add one above.

- **Transition:** state assigned in services/builder.py

- **Source:** services/builder.py

##### Item 4

- **State:** FAILED

- **Transition:** status assigned in services/deployer.py

- **Source:** services/deployer.py

##### Item 5

- **State:** DEPLOYING

- **Transition:** status assigned in services/cloud/aws.py

- **Source:** services/cloud/aws.py

#### End To End Transaction Paths

_No entries found._

#### Workflow State Transitions

##### Item 1

- **Workflow:** CRUD Operations

###### States

- ACTIVE

###### Transitions

###### Item 1

- **From:** previous state

- **To:** ACTIVE

- **Trigger:** status assigned in services/cloud/aws.py

- **Source:** services/cloud/aws.py

##### Item 2

- **Workflow:** Form/Loading State

###### States

- ERROR

###### Transitions

###### Item 1

- **From:** previous state

- **To:** ERROR

- **Trigger:** status assigned in services/cloud/aws.py

- **Source:** services/cloud/aws.py

##### Item 3

- **Workflow:** Deployment/Pipeline

###### States

- No items yet. Add one above.
- FAILED
- DEPLOYING

###### Transitions

###### Item 1

- **From:** previous state

- **To:** No items yet. Add one above.

- **Trigger:** state assigned in services/builder.py

- **Source:** services/builder.py

###### Item 2

- **From:** previous state

- **To:** FAILED

- **Trigger:** status assigned in services/deployer.py

- **Source:** services/deployer.py

###### Item 3

- **From:** previous state

- **To:** DEPLOYING

- **Trigger:** status assigned in services/cloud/aws.py

- **Source:** services/cloud/aws.py

#### Cron Batch Jobs

_No entries found._

#### Exception Handling Behavior

##### Item 1

- **Source:** app.py

- **Pattern:** Python HTTP error response handling

- **Surfaced At:** service-layer

- **Impact:** Specific HTTP error responses returned to client on error conditions

##### Item 2

- **Source:** config.py

- **Pattern:** Python broad exception handler (except: or except Exception:)

- **Surfaced At:** service-layer

- **Impact:** Broad exception caught — may swallow errors. Consider using specific exception types

##### Item 3

- **Source:** services/builder.py

- **Pattern:** Python broad exception handler (except: or except Exception:)

- **Surfaced At:** service-layer

- **Impact:** Broad exception caught — may swallow errors. Consider using specific exception types

##### Item 4

- **Source:** services/gitlab_pusher.py

- **Pattern:** Python specific exception handling

- **Surfaced At:** service-layer

- **Impact:** Specific exception types caught — good error handling practice

##### Item 5

- **Source:** services/cloud/aws.py

- **Pattern:** Python broad exception handler (except: or except Exception:)

- **Surfaced At:** service-layer

- **Impact:** Broad exception caught — may swallow errors. Consider using specific exception types

##### Item 6

- **Source:** services/cloud/aws.py

- **Pattern:** Python specific exception handling

- **Surfaced At:** service-layer

- **Impact:** Specific exception types caught — good error handling practice

#### Missing Or Weak Areas

##### Item 1

- **Issue:** No high-confidence runtime flows could be inferred

- **Why It Matters:** Cannot reconstruct reliable user journeys; behavioral documentation will be speculative

###### Affected Flows

_No entries found._

- **Confidence:** high

- **Suggested Next Refinement:** Verify app.routes.ts exists and component files follow Angular naming conventions (*.component.ts, *.page.ts)

##### Item 2

- **Issue:** No Angular route file found (app.routes.ts / app-routing.module.ts)

- **Why It Matters:** Route→component mapping is not confirmed — all entry points are inferred from file names only

###### Affected Flows

_No entries found._

- **Confidence:** high

- **Suggested Next Refinement:** Locate routing module — check NgModule imports or look for standalone bootstrapApplication() with routes array

#### Remediation Notes

##### Item 1

- **Reason:** Route file not found — flow entry points inferred from file naming only, not from actual route configuration

###### Files To Inspect

- app.routes.ts
- app-routing.module.ts

- **Issue Type:** analysis-gap

##### Item 2

- **Reason:** No test files found — runtime behavior cannot be validated against test assertions or mocked service expectations

###### Files To Inspect

_No entries found._

- **Issue Type:** missing-tests

#### Confidence Notes

- 0 total flows inferred (0 high / 0 medium / 0 low confidence)
- Backend repo: flows inferred from controller→service→repository import chains
- Route-confirmed entry points: 0 of 0
- Service methods confirmed: 0 of 0 flows
- State transitions grouped into 3 workflow(s)
- 6 exception handling pattern(s) detected

#### Llm Discovered Flows

##### Item 1

- **Name:** Agent Query Execution

- **Trigger:** User submits a query through POST /api/query

###### Steps

- User sends query request to POST /api/query
- Agent service processes the query
- System returns query results

- **Confidence:** high

##### Item 2

- **Name:** Build Creation and Retrieval

- **Trigger:** User initiates a build via POST /api/build

###### Steps

- User triggers build creation at POST /api/build
- Build process executes
- User retrieves build list via GET /api/builds
- User accesses specific build artifacts via GET /api/builds/{build_path:path}/presigned

- **Confidence:** high

##### Item 3

- **Name:** Deployment and Status Monitoring

- **Trigger:** User deploys application via POST /api/deploy

###### Steps

- User submits deployment request to POST /api/deploy
- Deployment process initiates
- User monitors deployment status via GET /api/deploy/{deployment_id}/status
- System returns current deployment status

- **Confidence:** high

##### Item 4

- **Name:** Deployment Rollback

- **Trigger:** User initiates rollback via POST /api/deploy/rollback

###### Steps

- User identifies failed or problematic deployment
- User submits rollback request to POST /api/deploy/rollback
- System reverts to previous deployment version
- Rollback completion confirmed

- **Confidence:** medium

##### Item 5

- **Name:** System Health Verification

- **Trigger:** User or monitoring system checks system status via GET /api/health

###### Steps

- User or automated monitor requests health check at GET /api/health
- Agent service validates operational status
- System returns health status response

- **Confidence:** medium

#### Llm Middleware Insights

##### Item 1

- **Source:** app.py - CORSMiddleware

- **Behavior:** Enables Cross-Origin Resource Sharing by allowing requests from different domains. The middleware is imported but not configured in the visible code snippet, so default CORS settings would apply (likely restrictive).

- **Impact:** Controls which frontend origins can access this API. Without explicit configuration shown, cross-origin requests may be blocked, affecting frontend-to-backend communication. This is a critical security boundary for the request pipeline.

##### Item 2

- **Source:** app.py - lifespan context manager

- **Behavior:** Initializes global state (agent, builder_service, deployer_service) on application startup and manages cleanup on shutdown. Uses FastAPI's lifespan event system to coordinate resource initialization before any requests are processed.

- **Impact:** Ensures dependent services are ready before request handling begins. If initialization fails, the application won't start. All subsequent requests depend on these globals being properly initialized. This is a startup gate that affects the entire request pipeline's availability.

##### Item 3

- **Source:** app.py - File upload constraints (MAX_FILE_SIZE, MAX_FILES, SUPPORTED_EXTENSIONS)

- **Behavior:** Defines validation rules for file uploads: 2MB per file limit, maximum 5 files, and whitelist of allowed extensions (.txt, .md, .xlsx, .docx, .pdf). These constraints would typically be enforced in route handlers or a custom middleware.

- **Impact:** Prevents resource exhaustion and malicious file uploads. Requests exceeding these limits should be rejected early in the pipeline, reducing backend processing load. Acts as a gating mechanism for the /upload endpoint.

##### Item 4

- **Source:** services/builder.py - _BLOCKED_PATTERNS regex validation

- **Behavior:** Pre-LLM request validation that scans build requests against regex patterns to reject destructive operations (database deletion, infrastructure destruction, credential harvesting). This is a guardrail executed BEFORE code generation, not during request handling but during business logic processing.

- **Impact:** Prevents malicious or dangerous code generation requests from reaching the LLM agent. Acts as a security filter in the request processing pipeline that short-circuits dangerous requests before expensive LLM invocations occur. Reduces attack surface by rejecting harmful intents early.

#### Middleware Chain

##### Item 1

- **Source:** app.py

- **Middleware Name:** CORSMiddleware

- **Order:** 0

- **Purpose:** CORS handling

##### Item 2

- **Source:** services/builder.py

- **Middleware Name:** CORSMiddleware

- **Order:** 1

- **Purpose:** CORS handling
