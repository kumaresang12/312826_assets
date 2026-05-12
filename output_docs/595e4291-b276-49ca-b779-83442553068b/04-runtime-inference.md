# Runtime Behavior Inference

Generated at: 2026-05-12T13:00:00.237Z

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
- System processes query through agents-service
- Service returns query results
- User receives response

- **Confidence:** high

### Item 2

- **Name:** Build Creation and Deployment Pipeline

- **Trigger:** User initiates build process via POST /api/build

#### Steps

- User triggers build creation at POST /api/build
- System constructs build artifacts
- Build is stored and indexed
- User can retrieve build list via GET /api/builds
- User deploys build using POST /api/deploy
- Deployment status tracked via GET /api/deploy/{deployment_id}/status

- **Confidence:** high

### Item 3

- **Name:** Build Artifact Access

- **Trigger:** User requests presigned URL for build artifact via GET /api/builds/{build_path:path}/presigned

#### Steps

- User specifies build path
- System generates presigned URL for secure access
- User receives temporary access credentials
- User downloads or accesses build artifact

- **Confidence:** high

### Item 4

- **Name:** Deployment Rollback

- **Trigger:** User initiates rollback via POST /api/deploy/rollback

#### Steps

- User identifies failed or problematic deployment
- User submits rollback request to POST /api/deploy/rollback
- System reverts to previous deployment state
- User verifies rollback status via GET /api/deploy/{deployment_id}/status

- **Confidence:** high

### Item 5

- **Name:** System Health Monitoring

- **Trigger:** User or monitoring system checks health via GET /api/health

#### Steps

- User/system requests health status from GET /api/health
- Agents service responds with health metrics
- User receives service availability and status information

- **Confidence:** medium

## Llm Middleware Insights

### Item 1

- **Source:** app.py - CORSMiddleware

- **Behavior:** Enables Cross-Origin Resource Sharing by allowing requests from different domains. The middleware is imported but not configured with specific origins in the visible code, which means it likely uses default permissive settings or is configured elsewhere.

- **Impact:** Allows frontend applications on different domains to make requests to this FastAPI backend. Without explicit origin restrictions, this could pose security risks if not properly configured. Requests include CORS headers in responses, enabling browser-based cross-origin requests.

### Item 2

- **Source:** app.py - lifespan context manager

- **Behavior:** Implements application lifecycle management using FastAPI's @asynccontextmanager decorator. Initializes the Agent, BuilderService, and DeployerService on startup. Runs cleanup code on shutdown (though cleanup code is not shown in the snippet).

- **Impact:** Ensures critical services are ready before any requests are processed. All subsequent requests depend on successful agent initialization. If initialization fails, the application startup fails and no requests are served. Global state is set during startup, making these services available to all request handlers.

### Item 3

- **Source:** services/builder.py - _BLOCKED_PATTERNS validation

- **Behavior:** Pre-request validation middleware that checks incoming build requests against regex patterns for destructive, malicious, or out-of-scope operations. Patterns block infrastructure destruction commands (DELETE, DROP, TRUNCATE), credential harvesting attempts, and other dangerous operations BEFORE the LLM is invoked.

- **Impact:** Acts as a security guardrail that rejects malicious requests at the validation layer before code generation occurs. Prevents LLM prompt injection attacks and ensures no destructive code is ever generated. Requests matching blocked patterns are rejected early, reducing computational overhead and preventing potential system damage.

### Item 4

- **Source:** app.py - File upload constraints (MAX_FILE_SIZE, MAX_FILES, SUPPORTED_EXTENSIONS)

- **Behavior:** Implicit middleware-level validation that enforces file upload restrictions: 2MB per file maximum, 5 files maximum, and only .txt, .md, .xlsx, .docx, .pdf extensions allowed. These constraints are checked during file processing.

- **Impact:** Protects against resource exhaustion attacks and malicious file uploads. Limits request payload size and prevents execution of unsupported file types. Requests exceeding these limits should be rejected or truncated, reducing attack surface and server resource consumption.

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
