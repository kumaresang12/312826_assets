# Runtime Behavior Inference

Generated at: 2026-05-10T13:50:10.801Z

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
- Results returned to user

- **Confidence:** high

### Item 2

- **Name:** Build Creation and Retrieval

- **Trigger:** User initiates build process via POST /api/build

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

- User initiates deployment at POST /api/deploy
- Deployment process begins
- User monitors deployment status via GET /api/deploy/{deployment_id}/status
- User can rollback if needed via POST /api/deploy/rollback

- **Confidence:** high

### Item 4

- **Name:** Agent Management and Discovery

- **Trigger:** User accesses agent information via GET /agents or GET /api/agents

#### Steps

- User requests available agents via GET /agents or GET /api/agents
- Agent service returns list of registered agents
- User views agent details and capabilities

- **Confidence:** medium

### Item 5

- **Name:** System Health Verification

- **Trigger:** User or monitoring system checks service health via GET /api/health

#### Steps

- User/system sends health check request to GET /api/health
- Agent service responds with health status
- User verifies system availability

- **Confidence:** medium

## Llm Middleware Insights

### Item 1

- **Source:** app.py - CORSMiddleware

- **Behavior:** Enables Cross-Origin Resource Sharing by allowing requests from different domains. The middleware is imported but not configured in the visible code snippet, so default settings would apply (likely restrictive).

- **Impact:** Controls which frontend origins can access this API. Without explicit configuration shown, cross-origin requests may be blocked or allowed based on FastAPI defaults. This affects frontend-to-backend communication in distributed architectures.

### Item 2

- **Source:** app.py - lifespan context manager

- **Behavior:** Lifecycle hook that initializes the Agent, BuilderService, and DeployerService on application startup. Runs once when the FastAPI app starts and handles cleanup on shutdown.

- **Impact:** Ensures critical services are ready before any requests are processed. Delays first request until initialization completes. If initialization fails, the entire application fails to start. Global state is set here, making these services available to all subsequent requests.

### Item 3

- **Source:** app.py - File Upload Constraints (implicit middleware)

- **Behavior:** Enforces file upload limits: MAX_FILE_SIZE (2MB per file), MAX_FILES (5 files), and SUPPORTED_EXTENSIONS (.txt, .md, .xlsx, .docx, .pdf). These constraints should be validated in request handlers.

- **Impact:** Prevents resource exhaustion and malicious uploads. Requests exceeding these limits should be rejected early. Without explicit middleware implementation shown, validation likely occurs in route handlers, creating inconsistent enforcement across endpoints.

### Item 4

- **Source:** services/builder.py - _BLOCKED_PATTERNS guardrail

- **Behavior:** Pre-LLM validation layer that regex-matches incoming build requests against destructive patterns (database deletion, infrastructure destruction, credential harvesting). Rejection occurs BEFORE code generation.

- **Impact:** Acts as a security interceptor preventing malicious prompts from reaching the LLM. Blocks requests at the application logic layer rather than HTTP middleware layer. Reduces attack surface by preventing dangerous code generation requests from being processed, protecting infrastructure and data.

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
