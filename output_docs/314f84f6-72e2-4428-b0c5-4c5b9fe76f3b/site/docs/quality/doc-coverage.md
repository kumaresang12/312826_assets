# AI-driven software delivery automation — natural-language requirements to generated, built, and cloud-deployed applications Documentation — Doc coverage (per-symbol)

Every public, documentable symbol in non-test files, with a 'Has docstring?' verdict. Languages whose docstrings live **before** the declaration (JSDoc, Javadoc, Rustdoc, Go doc) aren't detectable from the chunk text alone — the parser hands us the declaration without the preceding comment block. Those rows are reported as **undetected**, never as undocumented, so the page never lies about coverage.

| Signal | Value |
|---|---|
| Public documentable symbols | 70 |
| Detection-supported (Python today) | 70 |
| Documented | 70 |
| Undocumented | 0 |
| Undetected (language-limited) | 0 |
| Coverage ratio (over detected) | 100% (70/70) |

## Symbols by module (detection-supported only)

Undocumented symbols within each module render first (the 'go fix this' priority).

### `/`

_30 symbol(s); 30 documented (100% (30/30))._

| Symbol | Kind | Has docstring? | Source |
|---|---|---|---|
| `Agent` | `class` | ✅ yes | `agent.py:23` |
| `AgentState` | `class` | ✅ yes | `agent.py:13` |
| `BuildResponse` | `class` | ✅ yes | `app.py:142` |
| `Config` | `class` | ✅ yes | `config.py:8` |
| `DeployRequest` | `class` | ✅ yes | `app.py:162` |
| `DeployResponse` | `class` | ✅ yes | `app.py:188` |
| `QueryResponse` | `class` | ✅ yes | `app.py:131` |
| `agents_frontend` | `function` | ✅ yes | `app.py:213` |
| `build_extra_instructions` | `function` | ✅ yes | `app.py:504` |
| `clean_markdown` | `function` | ✅ yes | `app.py:628` |
| `create_build` | `function` | ✅ yes | `app.py:309` |
| `deploy_build` | `function` | ✅ yes | `app.py:393` |
| `deployment_status` | `function` | ✅ yes | `app.py:457` |
| `extract_file_context` | `function` | ✅ yes | `app.py:522` |
| `extract_html_content` | `function` | ✅ yes | `app.py:615` |
| `get_build_presigned_url` | `function` | ✅ yes | `app.py:439` |
| `health` | `function` | ✅ yes | `app.py:219` |
| `lifespan` | `function` | ✅ yes | `app.py:32` |
| `list_agents` | `function` | ✅ yes | `app.py:230` |
| `list_builds` | `function` | ✅ yes | `app.py:379` |
| `not_empty` | `function` | ✅ yes | `app.py:170` |
| `parse_docx` | `function` | ✅ yes | `app.py:587` |
| `parse_pdf` | `function` | ✅ yes | `app.py:603` |
| `parse_xlsx` | `function` | ✅ yes | `app.py:567` |
| `process_query` | `function` | ✅ yes | `app.py:241` |
| `rollback_deployment` | `function` | ✅ yes | `app.py:480` |
| `root` | `function` | ✅ yes | `app.py:207` |
| `run_query` | `function` | ✅ yes | `agent.py:208` |
| `valid_environment` | `function` | ✅ yes | `app.py:178` |
| `validate` | `function` | ✅ yes | `config.py:67` |

### `services`

_11 symbol(s); 11 documented (100% (11/11))._

| Symbol | Kind | Has docstring? | Source |
|---|---|---|---|
| `BuilderService` | `class` | ✅ yes | `services/builder.py:414` |
| `DeployerService` | `class` | ✅ yes | `services/deployer.py:11` |
| `GitLabPusher` | `class` | ✅ yes | `services/gitlab_pusher.py:16` |
| `deploy_build` | `function` | ✅ yes | `services/deployer.py:28` |
| `generate_build` | `function` | ✅ yes | `services/builder.py:444` |
| `get_presigned_url` | `function` | ✅ yes | `services/builder.py:578` |
| `get_presigned_urls_for_build` | `function` | ✅ yes | `services/builder.py:605` |
| `get_status` | `function` | ✅ yes | `services/deployer.py:116` |
| `list_builds` | `function` | ✅ yes | `services/builder.py:763` |
| `push_build` | `function` | ✅ yes | `services/gitlab_pusher.py:51` |
| `rollback` | `function` | ✅ yes | `services/deployer.py:127` |

### `services/cloud`

_29 symbol(s); 29 documented (100% (29/29))._

| Symbol | Kind | Has docstring? | Source |
|---|---|---|---|
| `AWSECSDeployer` | `class` | ✅ yes | `services/cloud/aws.py:263` |
| `AWSLambdaDeployer` | `class` | ✅ yes | `services/cloud/aws.py:691` |
| `AWSS3Provider` | `class` | ✅ yes | `services/cloud/aws.py:124` |
| `BuildArtifact` | `class` | ✅ yes | `services/cloud/base.py:15` |
| `CloudDeploymentProvider` | `class` | ✅ yes | `services/cloud/base.py:83` |
| `CloudStorageProvider` | `class` | ✅ yes | `services/cloud/base.py:43` |
| `DeploymentResult` | `class` | ✅ yes | `services/cloud/base.py:25` |
| `deploy` | `function` | ✅ yes | `services/cloud/aws.py:396` |
| `deploy` | `function` | ✅ yes | `services/cloud/aws.py:876` |
| `deploy` | `function` | ✅ yes | `services/cloud/base.py:86` |
| `download_directory` | `function` | ✅ yes | `services/cloud/aws.py:207` |
| `download_directory` | `function` | ✅ yes | `services/cloud/base.py:58` |
| `file_exists` | `function` | ✅ yes | `services/cloud/aws.py:229` |
| `file_exists` | `function` | ✅ yes | `services/cloud/base.py:70` |
| `generate_presigned_url` | `function` | ✅ yes | `services/cloud/aws.py:246` |
| `generate_presigned_url` | `function` | ✅ yes | `services/cloud/base.py:78` |
| `get_deployment_status` | `function` | ✅ yes | `services/cloud/aws.py:589` |
| `get_deployment_status` | `function` | ✅ yes | `services/cloud/aws.py:1012` |
| `get_deployment_status` | `function` | ✅ yes | `services/cloud/base.py:106` |
| `list_files` | `function` | ✅ yes | `services/cloud/aws.py:237` |
| `list_files` | `function` | ✅ yes | `services/cloud/base.py:74` |
| `rollback` | `function` | ✅ yes | `services/cloud/aws.py:638` |
| `rollback` | `function` | ✅ yes | `services/cloud/aws.py:1048` |
| `rollback` | `function` | ✅ yes | `services/cloud/base.py:110` |
| `upload_bytes` | `function` | ✅ yes | `services/cloud/aws.py:193` |
| `upload_directory` | `function` | ✅ yes | `services/cloud/aws.py:156` |
| `upload_directory` | `function` | ✅ yes | `services/cloud/base.py:46` |
| `upload_file` | `function` | ✅ yes | `services/cloud/aws.py:179` |
| `zip_build_with_deps` | `function` | ✅ yes | `services/cloud/aws.py:48` |
