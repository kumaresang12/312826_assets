# Runtime Behavior Inference

Generated at: 2026-05-10T14:28:18.662Z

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

- User triggers build creation at POST /api/build
- Build process executes
- User retrieves build list via GET /api/builds
- User accesses specific build artifacts via GET /api/builds/{build_path:path}/presigned

- **Confidence:** high

### Item 3

- **Name:** Deployment and Status Monitoring

- **Trigger:** User deploys application via POST /api/deploy

#### Steps

- User submits deployment request to POST /api/deploy
- Deployment process initiates
- User monitors deployment status via GET /api/deploy/{deployment_id}/status
- System returns current deployment status

- **Confidence:** high

### Item 4

- **Name:** Deployment Rollback

- **Trigger:** User initiates rollback via POST /api/deploy/rollback

#### Steps

- User identifies failed or problematic deployment
- User submits rollback request to POST /api/deploy/rollback
- System reverts to previous deployment version
- Rollback completion confirmed

- **Confidence:** medium

### Item 5

- **Name:** System Health Verification

- **Trigger:** User or monitoring system checks system status via GET /api/health

#### Steps

- User or automated monitor requests health check at GET /api/health
- Agent service validates operational status
- System returns health status response

- **Confidence:** medium

## Llm Middleware Insights

### Item 1

- **Source:** app.py - CORSMiddleware

- **Behavior:** Enables Cross-Origin Resource Sharing by allowing requests from different domains. The middleware is imported but not configured in the visible code snippet, so default CORS settings would apply (likely restrictive).

- **Impact:** Controls which frontend origins can access this API. Without explicit configuration shown, cross-origin requests may be blocked, affecting frontend-to-backend communication. This is a critical security boundary for the request pipeline.

### Item 2

- **Source:** app.py - lifespan context manager

- **Behavior:** Initializes global state (agent, builder_service, deployer_service) on application startup and manages cleanup on shutdown. Uses FastAPI's lifespan event system to coordinate resource initialization before any requests are processed.

- **Impact:** Ensures dependent services are ready before request handling begins. If initialization fails, the application won't start. All subsequent requests depend on these globals being properly initialized. This is a startup gate that affects the entire request pipeline's availability.

### Item 3

- **Source:** app.py - File upload constraints (MAX_FILE_SIZE, MAX_FILES, SUPPORTED_EXTENSIONS)

- **Behavior:** Defines validation rules for file uploads: 2MB per file limit, maximum 5 files, and whitelist of allowed extensions (.txt, .md, .xlsx, .docx, .pdf). These constraints would typically be enforced in route handlers or a custom middleware.

- **Impact:** Prevents resource exhaustion and malicious file uploads. Requests exceeding these limits should be rejected early in the pipeline, reducing backend processing load. Acts as a gating mechanism for the /upload endpoint.

### Item 4

- **Source:** services/builder.py - _BLOCKED_PATTERNS regex validation

- **Behavior:** Pre-LLM request validation that scans build requests against regex patterns to reject destructive operations (database deletion, infrastructure destruction, credential harvesting). This is a guardrail executed BEFORE code generation, not during request handling but during business logic processing.

- **Impact:** Prevents malicious or dangerous code generation requests from reaching the LLM agent. Acts as a security filter in the request processing pipeline that short-circuits dangerous requests before expensive LLM invocations occur. Reduces attack surface by rejecting harmful intents early.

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
