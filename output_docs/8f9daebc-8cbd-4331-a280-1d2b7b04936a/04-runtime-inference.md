# Runtime Behavior Inference

Generated at: 2026-05-13T03:50:41.433Z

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
- Service returns query results to user

- **Confidence:** high

### Item 2

- **Name:** Build Creation and Retrieval

- **Trigger:** User initiates build process via POST /api/build

#### Steps

- User triggers build creation at POST /api/build
- System creates build artifact
- User retrieves build list via GET /api/builds
- User accesses specific build via GET /api/builds/{build_path:path}/presigned

- **Confidence:** high

### Item 3

- **Name:** Deployment and Status Monitoring

- **Trigger:** User deploys application via POST /api/deploy

#### Steps

- User initiates deployment at POST /api/deploy
- System processes deployment request
- User checks deployment status via GET /api/deploy/{deployment_id}/status
- User monitors deployment progress

- **Confidence:** high

### Item 4

- **Name:** Deployment Rollback

- **Trigger:** User detects deployment issue and initiates rollback via POST /api/deploy/rollback

#### Steps

- User monitors deployment status
- User identifies deployment failure or issue
- User triggers rollback at POST /api/deploy/rollback
- System reverts to previous deployment state

- **Confidence:** high

### Item 5

- **Name:** System Health Verification

- **Trigger:** User or monitoring system checks service health via GET /api/health

#### Steps

- User or automated monitor requests health status
- System returns health check results from agents-service
- User verifies system availability and readiness

- **Confidence:** medium

## Llm Middleware Insights

### Item 1

- **Source:** app.py - CORSMiddleware

- **Behavior:** Enables Cross-Origin Resource Sharing by allowing requests from different domains. The middleware is imported but not configured in the visible code snippet, so default or implicit configuration applies.

- **Impact:** Permits or restricts cross-origin requests based on allowed origins. Without explicit configuration shown, this could either block all CORS requests (default restrictive) or allow all origins (if configured permissively). Affects client-side applications attempting to call this API from different domains.

### Item 2

- **Source:** app.py - lifespan context manager

- **Behavior:** Lifecycle hook that initializes global resources (Agent, BuilderService, DeployerService) on application startup and cleans them up on shutdown. Runs once per application instance.

- **Impact:** Ensures all subsequent requests have access to initialized services. If initialization fails, the application startup fails and no requests are processed. Delays first request until initialization completes. Affects all downstream request handlers that depend on these global objects.

### Item 3

- **Source:** app.py - File upload validation (implicit middleware layer)

- **Behavior:** Enforces constraints on file uploads: MAX_FILE_SIZE (2MB per file), MAX_FILES (5 files), and SUPPORTED_EXTENSIONS (.txt, .md, .xlsx, .docx, .pdf). These are validation rules applied to UploadFile parameters.

- **Impact:** Rejects requests with files exceeding size limits or unsupported formats before processing. Prevents resource exhaustion and malicious file uploads. Returns validation errors to clients, reducing backend processing load for invalid requests.

### Item 4

- **Source:** services/builder.py - _BLOCKED_PATTERNS regex validation

- **Behavior:** Pre-LLM guardrail that scans build requests against blocked regex patterns to reject destructive operations (database deletion, infrastructure destruction, credential harvesting). Executes BEFORE agent code generation.

- **Impact:** Prevents malicious or destructive prompts from reaching the LLM, blocking entire request processing early. Acts as a security filter that short-circuits the request pipeline if patterns match. Reduces attack surface by preventing code generation for dangerous operations. Returns rejection response without consuming LLM resources.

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
