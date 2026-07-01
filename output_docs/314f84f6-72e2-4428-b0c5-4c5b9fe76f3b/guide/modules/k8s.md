# Module — `k8s`

_Domain hint: `AI agents platform deployment infrastructure (Kubernetes manifests)`_

## Responsibility

Provides Kubernetes deployment manifests for the ih-agents platform, defining the full cluster topology for six/nine agent microservices (architect, business-analyst, developer, scrum-master, tester, ui-developer, ux-expert, build-deploy, builder) in the `ih-agent` namespace. Encompasses ConfigMaps and Secrets for agent runtime configuration (AWS credentials, model parameters, skill paths), Deployments running the `reinvention-ai/ih-agents` container via uvicorn, ClusterIP Services exposing each agent on port 8000, an Ingress routing `/riai/agent/*` paths to the appropriate backend services, and a Kustomize overlay tying the resources together with the `app=riai-agents` label. This module is isolated in the dependency graph and represents deployment infrastructure rather than application code.

## Public surface

- `agent-build-deploy`
- `ih-agent-config`
- `agent-architect`
- `agent-business-analyst`
- `agent-developer`
- `agent-scrum-master`
- `agent-tester`
- `agent-ui-developer`
- `agent-ux-expert`
- `agent-builder`
- `agents-ingress`
- `agent-env`
- `kustomization.yaml`

## Collaborators

- `reinvention-ai/ih-agents container image`
- `Kubernetes API (ConfigMap, Secret, Deployment, Service, Ingress)`
- `nginx ingress controller`
- `Kustomize`

## Files in this module

| File | Purpose | Exports |
|---|---|---|
| `k8s/agents-configmap.yml` | Defines Kubernetes ConfigMap resources for the ih-agent namespace, providing environment variable… | `agent-build-deploy`, `ih-agent-config` |
| `k8s/agents-deployment.yml` | Defines Kubernetes Deployment manifests for six distinct agent types (architect, business-analyst… | `agent-architect`, `agent-business-analyst`, `agent-developer`, … (+3) |
| `k8s/agents-ingress.yml` | Kubernetes Ingress resource that defines HTTP routing rules for agent services. Maps URL paths un… | `Ingress resource named 'agents-ingress'` |
| `k8s/agents-secret.yml` | Defines a Kubernetes Secret resource that stores environment configuration for agents, including… | `Secret:agent-env` |
| `k8s/agents-service.yml` | Defines Kubernetes Service resources that expose nine different agent deployments (architect, bui… | `agent-architect`, `agent-build-deploy`, `agent-business-analyst`, … (+6) |
| `k8s/kustomization.yaml` | Defines Kustomize configuration for Kubernetes deployment of the riai-agents application. Specifi… | `Kustomize configuration with app=riai-agents label` |

---

See also: [Modules index](index.md) — every module in this run.
