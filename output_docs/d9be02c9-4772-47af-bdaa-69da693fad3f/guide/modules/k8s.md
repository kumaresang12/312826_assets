# Module — `k8s`

_Domain hint: `Kubernetes deployment / DevOps infrastructure for an AI agent microservices platform (SDLC role agents)`_

## Responsibility

Provides the Kubernetes deployment manifests for the `riai-agents` platform, packaging six agent microservices (architect, business-analyst, developer, scrum-master, tester, ui-developer) into a complete deployable bundle. Defines their Deployments running uvicorn workers, ClusterIP Services on port 8000, an nginx Ingress that path-routes external traffic to each agent, ConfigMaps for build/deploy and runtime settings (AWS, model parameters, endpoints), Secrets for credentials (AWS, GitLab PAT, agent env), and a Kustomize overlay (`kustomization.yaml`) that aggregates these resources under the common label `app: riai-agents`. The module is isolated in the dependency graph — it is infrastructure-as-config consumed by the cluster, not by other code modules.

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

## Collaborators

- `Kubernetes API`
- `nginx-ingress controller`
- `uvicorn (agent runtime)`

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

See also: [Modules index](index.md) — every module in this run.
