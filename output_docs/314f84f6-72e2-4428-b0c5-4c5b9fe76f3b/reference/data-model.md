# AI-driven software delivery automation — natural-language requirements to generated, built, and cloud-deployed applications Documentation — Data Model

8 entities (0 persisted, 6 transient, 2 unknown) across 2 module(s); 0 typed relations across all entities.

Each row links to a per-entity page with a focused ER diagram, a fields table, inbound/outbound relations, and the API routes that reference the entity in their request or response schemas.

## Global ER diagram

Entities with typed fields. Edges derived from ORM relations (SQLAlchemy `relationship`, Django `ForeignKey/OneToOne/ManyToMany`, TypeORM `@ManyToOne/@OneToMany/...`) plus type-annotation inference; fallback to `*_id` naming convention for plain columns.

```mermaid
erDiagram
  AgentState {
    string messages
    string user_query
    string file_context
    string agent_type_override
    string output_format
    string extra_instructions
  }
  BuildArtifact {
    string build_number
    string project_name
    string local_path
    string remote_path
    string files
  }
  BuildResponse {
    boolean success
    string build_number
    string project_name
    string description
    string s3_path
    string presigned_url
    int files_count
    string timestamp
    string error
    boolean gitlab_enabled
    string gitlab_repo_url
    string gitlab_branch
    string gitlab_namespace
    string gitlab_project_url
    int gitlab_project_id
  }
  Config {
    string AWS_ACCESS_KEY_ID
    string AWS_SECRET_ACCESS_KEY
    string AWS_REGION
    string MODEL_ID
    int MAX_TOKENS
    float TEMPERATURE
    string AGENT_TYPE
    string AGENT_SKILLS_PATH
    string OUTPUT_FORMAT
    string BUILDS_BASE_DIR
    string S3_BUCKET_NAME
    string S3_BUILDS_PREFIX
    boolean GITLAB_ENABLED
    string GITLAB_URL
    string GITLAB_PAT
    string GITLAB_NAMESPACE
  }
  DeployRequest {
    string build_s3_path
    string build_number
    string environment
    string cloud_provider
    string service_config
  }
  DeployResponse {
    boolean success
    string deployment_id
    string build_number
    string cloud_provider
    string service_name
    string cluster_name
    string task_definition
    string image_uri
    string app_url
    string status
    string health_check
    string message
    string timestamp
    string error
  }
  DeploymentResult {
    boolean success
    string deployment_id
    string build_number
    string cloud_provider
    string service_name
    string cluster_name
    string task_definition
    string image_uri
    string app_url
    string status
    string health_check
    string message
    string timestamp
  }
  QueryResponse {
    boolean success
    string html_content
    string md_content
    string output_format
    string agent_type
    int files_processed
    string error
  }
```

## (root)

| Entity | Persisted | Fields (first few) | Relations | Source |
|---|---|---|---|---|
| [AgentState](../data-model/agentstate.md) | ? | `messages`, `user_query`, `file_context`, `agent_type_override`, `output_format`, `extra_instructions` | 0 | `agent.py:13` |
| [BuildResponse](../data-model/buildresponse.md) | 🧱 no | `success`, `build_number`, `project_name`, `description`, `s3_path`, `presigned_url`, … (9 more) | 0 | `app.py:142` |
| [Config](../data-model/config.md) | ? | `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `MODEL_ID`, `MAX_TOKENS`, `TEMPERATURE`, … (28 more) | 0 | `config.py:8` |
| [DeployRequest](../data-model/deployrequest.md) | 🧱 no | `build_s3_path`, `build_number`, `environment`, `cloud_provider`, `service_config` | 0 | `app.py:162` |
| [DeployResponse](../data-model/deployresponse.md) | 🧱 no | `success`, `deployment_id`, `build_number`, `cloud_provider`, `service_name`, `cluster_name`, … (8 more) | 0 | `app.py:188` |
| [QueryResponse](../data-model/queryresponse.md) | 🧱 no | `success`, `html_content`, `md_content`, `output_format`, `agent_type`, `files_processed`, … (1 more) | 0 | `app.py:131` |

## services/cloud

| Entity | Persisted | Fields (first few) | Relations | Source |
|---|---|---|---|---|
| [BuildArtifact](../data-model/buildartifact.md) | 🧱 no | `build_number`, `project_name`, `local_path`, `remote_path`, `files` | 0 | `services/cloud/base.py:15` |
| [DeploymentResult](../data-model/deploymentresult.md) | 🧱 no | `success`, `deployment_id`, `build_number`, `cloud_provider`, `service_name`, `cluster_name`, … (7 more) | 0 | `services/cloud/base.py:25` |
