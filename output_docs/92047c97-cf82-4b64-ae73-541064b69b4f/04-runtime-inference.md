# Runtime Behavior Inference

Generated at: 2026-05-12T18:31:37.608Z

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

- **Name:** Deployment Management

- **Trigger:** User deploys application via POST /api/deploy

#### Steps

- User initiates deployment at POST /api/deploy
- Deployment process begins
- User monitors deployment status via GET /api/deploy/{deployment_id}/status
- User can rollback deployment if needed via POST /api/deploy/rollback

- **Confidence:** high

### Item 4

- **Name:** Agent Discovery and Listing

- **Trigger:** User requests available agents via GET /agents or GET /api/agents

#### Steps

- User queries GET /agents or GET /api/agents endpoint
- System retrieves list of available agents from agents-service
- Agent list is returned to user

- **Confidence:** high

### Item 5

- **Name:** System Health Monitoring

- **Trigger:** User or monitoring system checks system status via GET /api/health

#### Steps

- User/monitor requests health check at GET /api/health
- System evaluates health status of agents-service and dependencies
- Health status is returned

- **Confidence:** medium

## Llm Middleware Insights

### Item 1

- **Source:** app.py - CORSMiddleware

- **Behavior:** Enables Cross-Origin Resource Sharing by allowing requests from different domains. The middleware is imported but configuration details are not shown in the snippet, so default or implicit CORS settings are applied.

- **Impact:** Permits or restricts cross-origin requests based on CORS policy. Without explicit configuration visible, this could allow all origins (permissive) or apply FastAPI defaults. Affects which frontend domains can communicate with this backend.

### Item 2

- **Source:** app.py - lifespan context manager

- **Behavior:** Lifecycle hook that initializes global state (agent, builder_service, deployer_service) on application startup and handles cleanup on shutdown. Runs once per application instance.

- **Impact:** Ensures critical services are ready before any requests are processed. Delays first request until initialization completes. If initialization fails, the entire application fails to start. Singleton pattern for services means all requests share the same instances—potential bottleneck or state pollution if services aren't thread-safe.

### Item 3

- **Source:** app.py - File Upload Validation (implicit middleware)

- **Behavior:** Enforces constraints on file uploads: MAX_FILE_SIZE (2MB per file), MAX_FILES (5 files), and SUPPORTED_EXTENSIONS (.txt, .md, .xlsx, .docx, .pdf). These are checked before processing.

- **Impact:** Rejects oversized or unsupported file uploads early, preventing resource exhaustion and malicious file processing. Reduces backend processing load by filtering at ingestion point. Clients receive validation errors for non-compliant uploads.

### Item 4

- **Source:** services/builder.py - _BLOCKED_PATTERNS guardrail

- **Behavior:** Pre-LLM validation layer that scans build requests against regex patterns to detect and reject destructive, malicious, or out-of-scope operations (database destruction, credential harvesting, etc.) BEFORE code generation occurs.

- **Impact:** Prevents dangerous code generation by blocking requests at the validation stage rather than post-generation. Acts as a security firewall that reduces attack surface. Improves safety by ensuring the LLM never processes harmful prompts. Requests matching blocked patterns fail fast with descriptive error messages, protecting infrastructure from accidental or intentional destruction.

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
