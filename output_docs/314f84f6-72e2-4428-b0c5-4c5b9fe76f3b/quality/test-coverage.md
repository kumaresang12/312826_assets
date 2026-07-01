# AI-driven software delivery automation — natural-language requirements to generated, built, and cloud-deployed applications Documentation — Test coverage (per-symbol)

Every public, documentable symbol declared in **non-test** files, grouped by module. The 'Referenced by tests?' column is a token-grep of the symbol's short name across every test file's chunk text — honest on the over-count side (a comment that mentions the symbol name will count as a reference; we'd rather over-count than miss real coverage).

| Signal | Value |
|---|---|
| Public documentable symbols (non-test files) | 70 |
| Referenced by at least one test file | 0 |
| Untested | 70 |
| Test files scanned | 0 |
| Coverage ratio | 0% (0/70) |

## Symbols by module

Untested symbols within each module render first (audit priority). Tested rows follow.

### `/`

_30 symbol(s); 0 referenced (0% (0/30))._

| Symbol | Kind | Referenced? | Source |
|---|---|---|---|
| `Agent` | `class` | ❌ no | `agent.py:23` |
| `AgentState` | `class` | ❌ no | `agent.py:13` |
| `BuildResponse` | `class` | ❌ no | `app.py:142` |
| `Config` | `class` | ❌ no | `config.py:8` |
| `DeployRequest` | `class` | ❌ no | `app.py:162` |
| `DeployResponse` | `class` | ❌ no | `app.py:188` |
| `QueryResponse` | `class` | ❌ no | `app.py:131` |
| `agents_frontend` | `function` | ❌ no | `app.py:213` |
| `build_extra_instructions` | `function` | ❌ no | `app.py:504` |
| `clean_markdown` | `function` | ❌ no | `app.py:628` |
| `create_build` | `function` | ❌ no | `app.py:309` |
| `deploy_build` | `function` | ❌ no | `app.py:393` |
| `deployment_status` | `function` | ❌ no | `app.py:457` |
| `extract_file_context` | `function` | ❌ no | `app.py:522` |
| `extract_html_content` | `function` | ❌ no | `app.py:615` |
| `get_build_presigned_url` | `function` | ❌ no | `app.py:439` |
| `health` | `function` | ❌ no | `app.py:219` |
| `lifespan` | `function` | ❌ no | `app.py:32` |
| `list_agents` | `function` | ❌ no | `app.py:230` |
| `list_builds` | `function` | ❌ no | `app.py:379` |
| `not_empty` | `function` | ❌ no | `app.py:170` |
| `parse_docx` | `function` | ❌ no | `app.py:587` |
| `parse_pdf` | `function` | ❌ no | `app.py:603` |
| `parse_xlsx` | `function` | ❌ no | `app.py:567` |
| `process_query` | `function` | ❌ no | `app.py:241` |
| `rollback_deployment` | `function` | ❌ no | `app.py:480` |
| `root` | `function` | ❌ no | `app.py:207` |
| `run_query` | `function` | ❌ no | `agent.py:208` |
| `valid_environment` | `function` | ❌ no | `app.py:178` |
| `validate` | `function` | ❌ no | `config.py:67` |

### `services`

_11 symbol(s); 0 referenced (0% (0/11))._

| Symbol | Kind | Referenced? | Source |
|---|---|---|---|
| `BuilderService` | `class` | ❌ no | `services/builder.py:414` |
| `DeployerService` | `class` | ❌ no | `services/deployer.py:11` |
| `GitLabPusher` | `class` | ❌ no | `services/gitlab_pusher.py:16` |
| `deploy_build` | `function` | ❌ no | `services/deployer.py:28` |
| `generate_build` | `function` | ❌ no | `services/builder.py:444` |
| `get_presigned_url` | `function` | ❌ no | `services/builder.py:578` |
| `get_presigned_urls_for_build` | `function` | ❌ no | `services/builder.py:605` |
| `get_status` | `function` | ❌ no | `services/deployer.py:116` |
| `list_builds` | `function` | ❌ no | `services/builder.py:763` |
| `push_build` | `function` | ❌ no | `services/gitlab_pusher.py:51` |
| `rollback` | `function` | ❌ no | `services/deployer.py:127` |

### `services/cloud`

_29 symbol(s); 0 referenced (0% (0/29))._

| Symbol | Kind | Referenced? | Source |
|---|---|---|---|
| `AWSECSDeployer` | `class` | ❌ no | `services/cloud/aws.py:263` |
| `AWSLambdaDeployer` | `class` | ❌ no | `services/cloud/aws.py:691` |
| `AWSS3Provider` | `class` | ❌ no | `services/cloud/aws.py:124` |
| `BuildArtifact` | `class` | ❌ no | `services/cloud/base.py:15` |
| `CloudDeploymentProvider` | `class` | ❌ no | `services/cloud/base.py:83` |
| `CloudStorageProvider` | `class` | ❌ no | `services/cloud/base.py:43` |
| `DeploymentResult` | `class` | ❌ no | `services/cloud/base.py:25` |
| `deploy` | `function` | ❌ no | `services/cloud/aws.py:396` |
| `deploy` | `function` | ❌ no | `services/cloud/aws.py:876` |
| `deploy` | `function` | ❌ no | `services/cloud/base.py:86` |
| `download_directory` | `function` | ❌ no | `services/cloud/aws.py:207` |
| `download_directory` | `function` | ❌ no | `services/cloud/base.py:58` |
| `file_exists` | `function` | ❌ no | `services/cloud/aws.py:229` |
| `file_exists` | `function` | ❌ no | `services/cloud/base.py:70` |
| `generate_presigned_url` | `function` | ❌ no | `services/cloud/aws.py:246` |
| `generate_presigned_url` | `function` | ❌ no | `services/cloud/base.py:78` |
| `get_deployment_status` | `function` | ❌ no | `services/cloud/aws.py:589` |
| `get_deployment_status` | `function` | ❌ no | `services/cloud/aws.py:1012` |
| `get_deployment_status` | `function` | ❌ no | `services/cloud/base.py:106` |
| `list_files` | `function` | ❌ no | `services/cloud/aws.py:237` |
| `list_files` | `function` | ❌ no | `services/cloud/base.py:74` |
| `rollback` | `function` | ❌ no | `services/cloud/aws.py:638` |
| `rollback` | `function` | ❌ no | `services/cloud/aws.py:1048` |
| `rollback` | `function` | ❌ no | `services/cloud/base.py:110` |
| `upload_bytes` | `function` | ❌ no | `services/cloud/aws.py:193` |
| `upload_directory` | `function` | ❌ no | `services/cloud/aws.py:156` |
| `upload_directory` | `function` | ❌ no | `services/cloud/base.py:46` |
| `upload_file` | `function` | ❌ no | `services/cloud/aws.py:179` |
| `zip_build_with_deps` | `function` | ❌ no | `services/cloud/aws.py:48` |
