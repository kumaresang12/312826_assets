# Module — `k8s` (LLD)

The `k8s` module stands at zero fan-in and zero fan-out because it is pure infrastructure-as-config: Kubernetes manifests consumed by the cluster orchestrator, not imported by other Python or application modules. Its responsibility is to package six SDLC role agents (architect, business-analyst, developer, scrum-master, tester, ui-developer) into a deployable bundle, with each agent running uvicorn workers behind a ClusterIP Service on port 8000 and exposed externally via the `agents-ingress` nginx Ingress resource that path-routes traffic by role. The public surface lists eleven manifest names—Deployments, Services, ConfigMaps (`agent-build-deploy`, `ih-agent-config`), Secrets (`agent-env`), the Ingress, and the Kustomize overlay (`kustomization.yaml`)—all of which aggregate under the label `app: riai-agents`.

Because this module declares no dependency on other modules in the codebase, it functions as a leaf in the logical architecture: operational teams apply `kustomization.yaml` to the cluster, but application code never references these YAML files. The collaborators—Kubernetes API, nginx-ingress controller, and the uvicorn runtime inside each container—are external to the repository. ConfigMaps carry AWS region settings, model parameters, and endpoint URLs; Secrets hold AWS credentials and a GitLab PAT, ensuring sensitive data stays out of version control while the rest of the configuration remains declarative.

The Codebase Guide entry for `k8s` enumerates all six YAML files and the Kustomize overlay, offering line-by-line purpose statements for readers who need to audit or extend the deployment topology.

_Domain hint: `Kubernetes deployment / DevOps infrastructure for an AI agent microservices platform (SDLC role agents)`_

## Responsibility

Provides the Kubernetes deployment manifests for the `riai-agents` platform, packaging six agent microservices (architect, business-analyst, developer, scrum-master, tester, ui-developer) into a complete deployable bundle. Defines their Deployments running uvicorn workers, ClusterIP Services on port 8000, an nginx Ingress that path-routes external traffic to each agent, ConfigMaps for build/deploy and runtime settings (AWS, model parameters, endpoints), Secrets for credentials (AWS, GitLab PAT, agent env), and a Kustomize overlay (`kustomization.yaml`) that aggregates these resources under the common label `app: riai-agents`. The module is isolated in the dependency graph — it is infrastructure-as-config consumed by the cluster, not by other code modules.

## At a glance

| Dimension | Value |
|---|---|
| Files | 6 |
| Public surface | 11 symbol(s) |
| Collaborators | 3 |
| Fan-in | 0 module(s) |
| Fan-out | 0 module(s) |

## Public surface

- `agent-build-deploy`
- `ih-agent-config`
- `agent-env`
- `agent-architect`
- `agent-business-analyst`
- `agent-developer`
- `agent-scrum-master`
- `agent-tester`
- `agent-ui-developer`
- `agents-ingress`
- `kustomization.yaml`

## Files in this module

| File | Purpose | Exports |
|---|---|---|
| `k8s/agents-configmap.yml` | Defines Kubernetes ConfigMaps for agent build/deploy configuration and ih-agent runtime configura… | `agent-build-deploy`, `ih-agent-config` |
| `k8s/agents-deployment.yml` | Defines Kubernetes Deployment manifests for six different agent types (architect, business-analys… | `agent-architect`, `agent-business-analyst`, `agent-developer`, … (+3) |
| `k8s/agents-ingress.yml` | Defines a Kubernetes Ingress resource that routes HTTP traffic to various agent services based on… | `agents-ingress` |
| `k8s/agents-secret.yml` | Defines Kubernetes Secret resources for storing sensitive configuration data for agents, includin… | `agent-env` |
| `k8s/agents-service.yml` | Defines Kubernetes Service resources that create ClusterIP endpoints for routing internal cluster… | `ClusterIP services on port 8000` |
| `k8s/kustomization.yaml` | This is a Kustomize configuration file that defines common labels (app: riai-agents) and aggregat… | `commonLabels`, `resources` |


---

**Related surfaces.** [Codebase Guide entry](../../guide/modules/k8s.md) · [LLD overview](../index.md) · [HLD Components](../../hld/components.md)
