# Runtime Behavior Inference

Generated at: 2026-05-13T04:01:14.081Z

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
- System returns query results to user

- **Confidence:** high

### Item 2

- **Name:** Build Creation and Retrieval

- **Trigger:** User initiates a build via POST /api/build

#### Steps

- User submits build request to POST /api/build
- Build service creates and processes the build
- User retrieves build list via GET /api/builds
- User accesses specific build artifacts via GET /api/builds/{build_path:path}/presigned

- **Confidence:** high

### Item 3

- **Name:** Deployment and Status Monitoring

- **Trigger:** User deploys application via POST /api/deploy

#### Steps

- User submits deployment request to POST /api/deploy
- Deployment service processes and initiates deployment
- User checks deployment status via GET /api/deploy/{deployment_id}/status
- System returns current deployment status

- **Confidence:** high

### Item 4

- **Name:** Deployment Rollback

- **Trigger:** User initiates rollback via POST /api/deploy/rollback

#### Steps

- User identifies failed or problematic deployment
- User submits rollback request to POST /api/deploy/rollback
- Deployment service reverts to previous version
- System confirms rollback completion

- **Confidence:** medium

### Item 5

- **Name:** Agent Management and Discovery

- **Trigger:** User accesses agent information via GET /agents or GET /api/agents

#### Steps

- User requests available agents list
- Agent service retrieves registered agents from agents-service.yml
- System returns agent inventory and status
- User can view agent capabilities and configurations

- **Confidence:** medium

## Llm Middleware Insights

### Item 1

- **Source:** app.py - CORSMiddleware

- **Behavior:** Enables Cross-Origin Resource Sharing by allowing requests from different domains. The middleware is imported but not explicitly configured in the provided snippet, which means it would use default settings if instantiated.

- **Impact:** Without explicit configuration, CORS would either be permissive (allowing all origins) or restrictive (blocking cross-origin requests). This affects whether frontend applications on different domains can communicate with this FastAPI backend. Missing explicit origin whitelist is a security concern.

### Item 2

- **Source:** app.py - Lifespan Context Manager

- **Behavior:** Initializes global state (agent, builder_service, deployer_service) on application startup and handles cleanup on shutdown. Uses FastAPI's asynccontextmanager decorator to manage application lifecycle events.

- **Impact:** All requests depend on successful initialization of the Agent and services. If initialization fails, the entire application becomes non-functional. Global state management means all requests share these instances, creating potential concurrency issues if services are not thread-safe. Startup delays block request handling until initialization completes.

### Item 3

- **Source:** app.py - File Upload Constraints

- **Behavior:** Defines validation rules: MAX_FILE_SIZE (2MB per file), MAX_FILES (5 files), and SUPPORTED_EXTENSIONS (.txt, .md, .xlsx, .docx, .pdf). These constraints are applied to UploadFile and File parameters.

- **Impact:** Requests with files exceeding 2MB or containing unsupported extensions will be rejected before reaching route handlers. Limits prevent resource exhaustion and restrict attack surface. However, validation logic must be explicitly implemented in route handlers—these constants alone don't enforce constraints without middleware or endpoint validation.

### Item 4

- **Source:** services/builder.py - _BLOCKED_PATTERNS Regex Validation

- **Behavior:** Pre-LLM guardrail that scans build requests against regex patterns to detect and reject destructive operations (database deletion, infrastructure destruction, credential harvesting). Validation occurs BEFORE agent/LLM invocation to prevent malicious code generation.

- **Impact:** Requests matching blocked patterns are rejected early, preventing the LLM from ever processing dangerous prompts. This is a critical security layer that reduces attack surface by filtering at the input stage. Regex-based blocking is performant but may have false positives/negatives depending on pattern sophistication. Blocks requests at application logic level, not HTTP middleware level.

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
