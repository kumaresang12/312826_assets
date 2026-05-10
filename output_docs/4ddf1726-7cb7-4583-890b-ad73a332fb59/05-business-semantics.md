# Business Semantics

Generated at: 2026-05-10T13:56:30.504Z

- **System Purpose:** This system enables users to build, deploy, and manage containerized applications across AWS cloud infrastructure with automated CI/CD workflows.

## Business Capabilities By Domain

### Item 1

- **Domain:** Content Management

#### Capabilities

- Browse agents
- Browse blog posts
- Browse builds
- Create build
- Create deploy
- Create or edit blog post
- Create query
- Download files
- Manage media library
- Publish blog post
- Upload files
- View blog post details
- View build details
- View deploy details

### Item 2

- **Domain:** Notifications & Preferences

#### Capabilities

- Mark notifications as read
- Update notification preferences
- View notifications

## Business Capabilities

- Browse agents
- Browse blog posts
- Browse builds
- Create build
- Create deploy
- Create or edit blog post
- Create query
- Download files
- Manage media library
- Mark notifications as read
- Publish blog post
- Update notification preferences
- Upload files
- View blog post details
- View build details
- View deploy details
- View notifications

## Process Candidates

- Content authoring and publishing
- Content creation and discovery
- Content discovery and exploration
- Content lifecycle management
- Content publication workflow
- Notification read status management
- Notification review

## Actor Mapping

### Item 1

- **Actor:** Guest user

#### Capabilities

- Browse agents
- Browse blog posts
- Browse builds
- View blog post details
- View build details
- View deploy details

- **Confidence:** low

#### Evidence

_No entries found._

### Item 2

- **Actor:** Authenticated user

#### Capabilities

- Browse agents
- Browse blog posts
- Browse builds
- Create build
- Create deploy
- Create or edit blog post
- Create query
- Mark notifications as read
- Publish blog post
- Update notification preferences
- Upload files
- View notifications

- **Confidence:** low

#### Evidence

_No entries found._

## Business Rule Interpretations

- Content entities follow explicit multi-state authoring and publication lifecycle.
- Content publishing decision gates may exist before visibility.
- Notifications support read/unread state tracking and user preference management.
- Primary domain entities appear to follow explicit multi-state lifecycle transitions.
- Users likely can edit or modify their own contributions.
- Users likely control personal settings and preferences within authenticated areas.

## Missing Or Weak Areas

### Item 1

- **Issue:** 17 capability(ies) inferred with medium confidence from naming and structure evidence.

- **Why It Matters:** Product-level interpretation may be directionally correct but not fully explicit in source behavior.

#### Affected Flows

- Browse blog posts
- View blog post details
- Create or edit blog post
- Publish blog post

- **Suggested Next Refinement:** Review domain service method names and route labels for explicit business vocabulary.

## Confidence Notes

- 17 business capabilities identified across 2 domains.
- 0 capabilities are strongly supported by runtime flow or route evidence.
- 17 capabilities are medium-confidence inferences from static structure and naming.
- 3 specific business domain(s) detected in repository structure.
- 0 runtime flow(s) were translated into process-level semantics.

## Llm Refined Capabilities

- Browse and manage deployment agents
- Create and monitor application builds
- Deploy applications to AWS ECS and Lambda
- Store and retrieve build artifacts from S3
- Generate presigned URLs for artifact downloads
- Query deployment status and history
- Rollback deployments to previous versions
- Configure cloud deployment and storage providers
- Track build and deployment results

- **Primary Domain:** Developer tooling / CI-CD Platform

## Llm Actor Mapping

### Item 1

- **Actor:** Guest User

- **Intent:** Explore platform capabilities and learn about deployment processes without committing to setup

#### Capabilities

- Browse agents
- Browse blog posts
- Browse builds
- View blog post details

### Item 2

- **Actor:** Developer

- **Intent:** Build, test, and deploy applications to AWS infrastructure with minimal manual intervention

#### Capabilities

- Browse agents
- Browse builds
- Create build
- Create and monitor application builds
- Deploy applications to AWS ECS and Lambda
- Store and retrieve build artifacts from S3
- Generate presigned URLs for artifact downloads
- Query deployment status and history
- Rollback deployments to previous versions

### Item 3

- **Actor:** DevOps Engineer

- **Intent:** Configure infrastructure, manage deployment pipelines, and ensure reliable CI/CD workflows across environments

#### Capabilities

- Browse and manage deployment agents
- Browse agents
- Browse builds
- Create and monitor application builds
- Deploy applications to AWS ECS and Lambda
- Store and retrieve build artifacts from S3
- Configure cloud deployment and storage providers
- Query deployment status and history
- Rollback deployments to previous versions
- Track build and deployment results

### Item 4

- **Actor:** Release Manager

- **Intent:** Oversee deployments, track release history, and manage rollbacks to ensure production stability

#### Capabilities

- Browse and manage deployment agents
- Browse builds
- Query deployment status and history
- Rollback deployments to previous versions
- Track build and deployment results

### Item 5

- **Actor:** Operations/SRE

- **Intent:** Monitor deployment health, troubleshoot issues, and maintain system reliability

#### Capabilities

- Browse and manage deployment agents
- Browse builds
- Query deployment status and history
- Track build and deployment results
- Rollback deployments to previous versions

## Llm Business Rule Interpretations

### Item 1

- **Rule:** Content entities follow explicit multi-state authoring and publication lifecycle

- **Interpretation:** Application configurations, deployment pipelines, and container definitions must progress through defined stages (draft, review, approved, published, archived) before becoming active. Users cannot skip stages or jump directly to production.

- **Impact:** Without this rule, untested or incomplete configurations could be deployed to production immediately, causing service outages, data loss, or security vulnerabilities. Teams lose audit trails and accountability for who changed what and when.

### Item 2

- **Rule:** Content publishing decision gates may exist before visibility

- **Interpretation:** Certain configurations or pipeline definitions require explicit approval from authorized reviewers before they become visible or executable in production environments. Not all users can unilaterally publish changes.

- **Impact:** Removing this rule allows any user to deploy untested code or infrastructure changes directly to production without peer review, increasing risk of breaking changes, security issues, and compliance violations. Organizations lose control over deployment quality and regulatory compliance.

### Item 3

- **Rule:** Notifications support read/unread state tracking and user preference management

- **Interpretation:** The system tracks which alerts and messages users have seen, and allows users to customize notification channels (email, Slack, in-app), frequency, and types of events they want to be notified about.

- **Impact:** Without this rule, users receive all notifications indiscriminately, leading to alert fatigue and missed critical deployment failures. Teams cannot tailor notifications to their roles, causing irrelevant alerts to distract developers and operators from actual issues.

### Item 4

- **Rule:** Primary domain entities appear to follow explicit multi-state lifecycle transitions

- **Interpretation:** Core objects like deployments, pipelines, and container builds move through defined states (pending, running, succeeded, failed, rolled back) with specific rules about which transitions are allowed. For example, a failed deployment cannot transition directly to succeeded without manual intervention.

- **Impact:** Without enforced state transitions, the system could enter inconsistent states where a deployment is simultaneously running and completed, or a pipeline could be deleted while actively executing. This causes data corruption, lost deployment history, and inability to troubleshoot failures.
