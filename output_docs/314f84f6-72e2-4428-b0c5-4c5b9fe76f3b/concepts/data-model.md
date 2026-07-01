# AI-driven software delivery automation — natural-language requirements to generated, built, and cloud-deployed applications Documentation — Data model (narrative)

The top-20 most-referenced domain entities and how they relate. Different framing from the technical [`reference/data-model.md`](../reference/data-model.md) page — that one shows every entity and every field; this one is the narrative version designed for a non-technical reader: only the entities other entities depend on, only the relations between them.

```mermaid
erDiagram
  AgentState {
    AnnotatedListoperatoradd messages
    str user_query
    str file_context
  }
  BuildArtifact {
    str build_number
    str project_name
    str local_path
  }
  BuildResponse {
    bool success
    str build_number
    str project_name
  }
  Config {
    str AWS_ACCESS_KEY_ID
    str AWS_SECRET_ACCESS_KEY
    str AWS_REGION
  }
  DeploymentResult {
    bool success
    str deployment_id
    str build_number
  }
  DeployRequest {
    str build_s3_path
    str build_number
    str environment
  }
  DeployResponse {
    bool success
    str deployment_id
    str build_number
  }
  QueryResponse {
    bool success
    str html_content
    str md_content
  }
```

_Top-20 narrative slice. The full diagram across every entity ships on the [technical reference page](../reference/data-model.md)._

## Top entities (by reference count)

_8 of 8 entities shown — the rest live on the technical reference page._

| Entity | Fields | References | Source |
|---|---|---|---|
| `AgentState` | 6 | 0 | `agent.py:13` |
| `BuildArtifact` | 5 | 0 | `services/cloud/base.py:15` |
| `BuildResponse` | 15 | 0 | `app.py:142` |
| `Config` | 34 | 0 | `config.py:8` |
| `DeploymentResult` | 13 | 0 | `services/cloud/base.py:25` |
| `DeployRequest` | 5 | 0 | `app.py:162` |
| `DeployResponse` | 14 | 0 | `app.py:188` |
| `QueryResponse` | 7 | 0 | `app.py:131` |
