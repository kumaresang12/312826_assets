# Runtime Behavior Inference

Generated at: 2026-05-12T13:15:52.216Z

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
- System routes query to agents-service
- Agent processes the query
- Results returned to user

- **Confidence:** high

### Item 2

- **Name:** Build Creation and Retrieval

- **Trigger:** User initiates build process via POST /api/build

#### Steps

- User triggers build creation at POST /api/build
- Build process starts in agents-service
- User retrieves build list via GET /api/builds
- User monitors build progress

- **Confidence:** high

### Item 3

- **Name:** Deployment with Artifact Management

- **Trigger:** User deploys application via POST /api/deploy

#### Steps

- User requests presigned URL for build artifact via GET /api/builds/{build_path:path}/presigned
- User uploads/accesses build artifact
- User initiates deployment via POST /api/deploy
- Deployment ID returned to user
- User checks deployment status via GET /api/deploy/{deployment_id}/status

- **Confidence:** high

### Item 4

- **Name:** Deployment Rollback

- **Trigger:** User detects deployment issue and initiates rollback

#### Steps

- User checks deployment status via GET /api/deploy/{deployment_id}/status
- User identifies failed or problematic deployment
- User submits rollback request via POST /api/deploy/rollback
- System reverts to previous deployment state

- **Confidence:** medium

### Item 5

- **Name:** System Health Monitoring

- **Trigger:** User or monitoring system checks service availability

#### Steps

- User/system calls GET /api/health
- Health status returned
- User verifies agents-service is operational

- **Confidence:** medium

## Llm Middleware Insights

### Item 1

- **Source:** app.py - CORSMiddleware

- **Behavior:** Enables Cross-Origin Resource Sharing by allowing requests from different domains. The middleware is imported but configuration details are not shown in the snippet, so default or unspecified CORS policies apply.

- **Impact:** Controls which origins can access the API. Without explicit configuration visible, this could either be overly permissive (allowing all origins) or restrictive. Affects all cross-origin requests - they will either be allowed/rejected based on CORS headers. Missing explicit configuration is a security concern for production.

### Item 2

- **Source:** app.py - lifespan asynccontextmanager

- **Behavior:** Application lifecycle manager that initializes the Agent and services on startup and cleans them up on shutdown. Runs once when the FastAPI app starts, before any requests are processed.

- **Impact:** Blocks application startup until Agent initialization completes. If Agent initialization fails, the entire application fails to start. All subsequent requests depend on successful completion of this initialization. Provides global state (agent, builder_service, deployer_service) for request handlers. No per-request overhead, but startup latency is incurred once.

### Item 3

- **Source:** app.py - File Upload Constraints (MAX_FILE_SIZE, MAX_FILES, SUPPORTED_EXTENSIONS)

- **Behavior:** Implicit validation constraints defined as module-level constants. These should be enforced in request handlers for file uploads via the UploadFile parameter.

- **Impact:** Limits request payload size to 2MB per file and 5 files maximum. Restricts uploads to specific file types (.txt, .md, .xlsx, .docx, .pdf). If not explicitly validated in handlers, requests exceeding these limits may be accepted, causing resource exhaustion or security issues. Requires explicit validation logic in endpoint handlers to be effective.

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
