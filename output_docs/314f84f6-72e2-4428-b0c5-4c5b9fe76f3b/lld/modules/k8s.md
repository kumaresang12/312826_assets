# Module — `k8s` (LLD)

The `k8s` module holds the complete Kubernetes deployment topology for the ih-agents platform, orchestrating nine specialized agent microservices—`agent-architect`, `agent-business-analyst`, `agent-developer`, `agent-scrum-master`, `agent-tester`, `agent-ui-developer`, `agent-ux-expert`, `agent-build-deploy`, and `agent-builder`—each fronted by a ClusterIP Service on port 8000 and backed by a Deployment running the `reinvention-ai/ih-agents` container image. The manifests in `agents-configmap.yml`, `agents-secret.yml`, and `agents-deployment.yml` inject AWS credentials, model parameters, and skill paths into the agent runtime, while `agents-ingress.yml` binds `/riai/agent/*` HTTP routes to the corresponding backend services via nginx ingress controller. A Kustomize overlay at `kustomization.yaml` applies the `app=riai-agents` label across all resources and co-locates them in the `ih-agent` namespace.

This module exhibits zero fan-in and zero fan-out because it lives outside the application's dependency graph: no other module imports from `k8s`, and `k8s` imports no application code. Its public surface enumerates the twelve resource names (ConfigMaps, Secrets, Deployments, Services, Ingress) that constitute the deployable artifact, making the module a pure infrastructure boundary rather than a code collaborator. The absence of dependent modules reflects its role as a terminal deployment target consumed only by `kubectl` or a CI/CD pipeline applying the rendered YAML.

For the file-level breakdown of the six manifests—including which agents receive which ConfigMap keys and how the Ingress paths map to Service selectors—consult the **Codebase Guide** entry for this module.

_Domain hint: `AI agents platform deployment infrastructure (Kubernetes manifests)`_

## Responsibility

Provides Kubernetes deployment manifests for the ih-agents platform, defining the full cluster topology for six/nine agent microservices (architect, business-analyst, developer, scrum-master, tester, ui-developer, ux-expert, build-deploy, builder) in the `ih-agent` namespace. Encompasses ConfigMaps and Secrets for agent runtime configuration (AWS credentials, model parameters, skill paths), Deployments running the `reinvention-ai/ih-agents` container via uvicorn, ClusterIP Services exposing each agent on port 8000, an Ingress routing `/riai/agent/*` paths to the appropriate backend services, and a Kustomize overlay tying the resources together with the `app=riai-agents` label. This module is isolated in the dependency graph and represents deployment infrastructure rather than application code.

## At a glance

| Dimension | Value |
|---|---|
| Files | 6 |
| Public surface | 13 symbol(s) |
| Collaborators | 4 |
| Fan-in | 0 module(s) |
| Fan-out | 0 module(s) |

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

**Related surfaces.** [Codebase Guide entry](../../guide/modules/k8s.md) · [LLD overview](../index.md) · [HLD Components](../../hld/components.md)
