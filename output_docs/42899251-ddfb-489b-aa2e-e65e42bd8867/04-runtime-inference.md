# Runtime Behavior Inference

Generated at: 2026-05-13T07:18:05.311Z

## Technical Sequence Flows

_No entries found._

## State Transitions

### Item 1

- **State:** ACTIVE

- **Transition:** status assigned in services/cloud/aws.py

- **Source:** services/cloud/aws.py

### Item 2

- **State:** ERROR

- **Transition:** status assigned in services/cloud/aws.py

- **Source:** services/cloud/aws.py

### Item 3

- **State:** No items yet. Add one above.

- **Transition:** state assigned in services/builder.py

- **Source:** services/builder.py

### Item 4

- **State:** FAILED

- **Transition:** status assigned in services/deployer.py

- **Source:** services/deployer.py

### Item 5

- **State:** DEPLOYING

- **Transition:** status assigned in services/cloud/aws.py

- **Source:** services/cloud/aws.py

## End To End Transaction Paths

_No entries found._

## Workflow State Transitions

### Item 1

- **Workflow:** CRUD Operations

#### States

- ACTIVE

#### Transitions

##### Item 1

- **From:** previous state

- **To:** ACTIVE

- **Trigger:** status assigned in services/cloud/aws.py

- **Source:** services/cloud/aws.py

### Item 2

- **Workflow:** Form/Loading State

#### States

- ERROR

#### Transitions

##### Item 1

- **From:** previous state

- **To:** ERROR

- **Trigger:** status assigned in services/cloud/aws.py

- **Source:** services/cloud/aws.py

### Item 3

- **Workflow:** Deployment/Pipeline

#### States

- No items yet. Add one above.
- FAILED
- DEPLOYING

#### Transitions

##### Item 1

- **From:** previous state

- **To:** No items yet. Add one above.

- **Trigger:** state assigned in services/builder.py

- **Source:** services/builder.py

##### Item 2

- **From:** previous state

- **To:** FAILED

- **Trigger:** status assigned in services/deployer.py

- **Source:** services/deployer.py

##### Item 3

- **From:** previous state

- **To:** DEPLOYING

- **Trigger:** status assigned in services/cloud/aws.py

- **Source:** services/cloud/aws.py

## Cron Batch Jobs

_No entries found._

## Exception Handling Behavior

### Item 1

- **Source:** app.py

- **Pattern:** Python HTTP error response handling

- **Surfaced At:** service-layer

- **Impact:** Specific HTTP error responses returned to client on error conditions

### Item 2

- **Source:** config.py

- **Pattern:** Python broad exception handler (except: or except Exception:)

- **Surfaced At:** service-layer

- **Impact:** Broad exception caught — may swallow errors. Consider using specific exception types

### Item 3

- **Source:** services/builder.py

- **Pattern:** Python broad exception handler (except: or except Exception:)

- **Surfaced At:** service-layer

- **Impact:** Broad exception caught — may swallow errors. Consider using specific exception types

### Item 4

- **Source:** services/gitlab_pusher.py

- **Pattern:** Python specific exception handling

- **Surfaced At:** service-layer

- **Impact:** Specific exception types caught — good error handling practice

### Item 5

- **Source:** services/cloud/aws.py

- **Pattern:** Python broad exception handler (except: or except Exception:)

- **Surfaced At:** service-layer

- **Impact:** Broad exception caught — may swallow errors. Consider using specific exception types

### Item 6

- **Source:** services/cloud/aws.py

- **Pattern:** Python specific exception handling

- **Surfaced At:** service-layer

- **Impact:** Specific exception types caught — good error handling practice

## Missing Or Weak Areas

### Item 1

- **Issue:** No high-confidence runtime flows could be inferred

- **Why It Matters:** Cannot reconstruct reliable user journeys; behavioral documentation will be speculative

#### Affected Flows

_No entries found._

- **Confidence:** high

- **Suggested Next Refinement:** Verify app.routes.ts exists and component files follow Angular naming conventions (*.component.ts, *.page.ts)

### Item 2

- **Issue:** No Angular route file found (app.routes.ts / app-routing.module.ts)

- **Why It Matters:** Route→component mapping is not confirmed — all entry points are inferred from file names only

#### Affected Flows

_No entries found._

- **Confidence:** high

- **Suggested Next Refinement:** Locate routing module — check NgModule imports or look for standalone bootstrapApplication() with routes array

## Remediation Notes

### Item 1

- **Reason:** Route file not found — flow entry points inferred from file naming only, not from actual route configuration

#### Files To Inspect

- app.routes.ts
- app-routing.module.ts

- **Issue Type:** analysis-gap

### Item 2

- **Reason:** No test files found — runtime behavior cannot be validated against test assertions or mocked service expectations

#### Files To Inspect

_No entries found._

- **Issue Type:** missing-tests

## Confidence Notes

- 0 total flows inferred (0 high / 0 medium / 0 low confidence)
- Backend repo: flows inferred from controller→service→repository import chains
- Route-confirmed entry points: 0 of 0
- Service methods confirmed: 0 of 0 flows
- State transitions grouped into 3 workflow(s)
- 6 exception handling pattern(s) detected

## Llm Discovered Flows

### Item 1

- **Name:** Agent Query Execution

- **Trigger:** User submits a query through POST /api/query

#### Steps

- User sends query request to POST /api/query
- Agent service processes the query
- System returns query results

- **Confidence:** high

### Item 2

- **Name:** Build Creation and Retrieval

- **Trigger:** User initiates a build via POST /api/build

#### Steps

- User submits build request to POST /api/build
- Build service creates and processes build
- User retrieves build list via GET /api/builds
- User accesses build artifacts via GET /api/builds/{build_path:path}/presigned

- **Confidence:** high

### Item 3

- **Name:** Deployment with Status Monitoring

- **Trigger:** User deploys application via POST /api/deploy

#### Steps

- User submits deployment request to POST /api/deploy
- Deployment service processes deployment
- User checks deployment status via GET /api/deploy/{deployment_id}/status
- System returns current deployment status

- **Confidence:** high

### Item 4

- **Name:** Deployment Rollback

- **Trigger:** User initiates rollback via POST /api/deploy/rollback

#### Steps

- User detects deployment issue and requests rollback
- User submits rollback request to POST /api/deploy/rollback
- Deployment service reverts to previous version
- User verifies rollback status via GET /api/deploy/{deployment_id}/status

- **Confidence:** high

### Item 5

- **Name:** Agent Management and Health Verification

- **Trigger:** User accesses agents via GET /agents or GET /api/agents

#### Steps

- User retrieves agent list via GET /agents or GET /api/agents
- System returns available agents from agents-service
- User verifies system health via GET /api/health
- System returns health status

- **Confidence:** medium

## Llm Middleware Insights

### Item 1

- **Source:** app.py - CORSMiddleware

- **Behavior:** Enables Cross-Origin Resource Sharing by allowing requests from different domains. The middleware is imported but configuration details are not shown in the snippet, so default or implicit CORS settings are applied.

- **Impact:** Allows or restricts cross-origin requests based on configured origins. Without explicit configuration visible, this could either be permissive (security risk) or use FastAPI defaults. Affects which frontend domains can communicate with this backend.

### Item 2

- **Source:** app.py - lifespan context manager

- **Behavior:** Lifecycle hook that initializes global state (agent, builder_service, deployer_service) on application startup and handles cleanup on shutdown. Uses asynccontextmanager to manage async initialization.

- **Impact:** Ensures critical services are ready before any requests are processed. Delays application startup until initialization completes. If initialization fails, the entire application fails to start. All subsequent requests depend on these globals being properly initialized. No per-request overhead, but single point of failure for service initialization.

### Item 3

- **Source:** app.py - File Upload Constraints (MAX_FILE_SIZE, MAX_FILES, SUPPORTED_EXTENSIONS)

- **Behavior:** Implicit validation constraints defined as module-level constants that should be enforced during file upload processing. These act as guardrails for the UploadFile endpoint.

- **Impact:** Prevents resource exhaustion and malicious file uploads by limiting file size (2MB), number of files (5), and file types (.txt, .md, .xlsx, .docx, .pdf). Requests exceeding these constraints should be rejected. Without explicit middleware enforcement shown, these constraints must be validated in route handlers.

### Item 4

- **Source:** services/builder.py - _BLOCKED_PATTERNS regex validation

- **Behavior:** Pre-LLM request filtering middleware that validates build requests against dangerous patterns before code generation. Uses regex patterns to detect destructive operations (delete/destroy database), credential harvesting, and malicious commands. Executes BEFORE agent invocation.

- **Impact:** Critical security layer that prevents the LLM from generating harmful code. Blocks requests matching patterns like 'delete database', 'drop table', 'truncate schema' at validation time. Reduces attack surface by rejecting malicious prompts early. Adds minimal latency (regex matching) but provides high security value. Incomplete snippet suggests more patterns exist for credential theft and other attacks.

## Middleware Chain

### Item 1

- **Source:** app.py

- **Middleware Name:** CORSMiddleware

- **Order:** 0

- **Purpose:** CORS handling

### Item 2

- **Source:** services/builder.py

- **Middleware Name:** CORSMiddleware

- **Order:** 1

- **Purpose:** CORS handling
