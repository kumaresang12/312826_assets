# code-analyser-repo-cgdxua87 — System Context

The system boundary is a single FastAPI application with eleven HTTP routes serving as the sole external interface, behind which sit six persona-based LangGraph agents (architect, business analyst, developer, tester, UX expert, deployment agent) orchestrated by `agent.py` and the root `app.py`. No traditional external system integrations appear in the substrate; instead, the boundary is drawn around AWS Bedrock for LLM inference and the cloud-provider abstractions in `services/cloud`, which delegate outbound calls to S3, ECS Fargate, and Lambda. The inbound contract is HTTP/JSON; the outbound contract is the `CloudStorageProvider` and `CloudDeploymentProvider` interfaces, making AWS the only first-class external dependency while keeping the core workflow logic — `BuilderService`, `DeployerService`, and `GitLabPusher` — cloud-agnostic.

The absence of explicit actor definitions or external-system hints in the substrate implies that authentication, rate-limiting, and tenant isolation are either handled upstream (API gateway, ingress controller) or deferred to a future layer. The eleven routes map to agent invocation endpoints and administrative surfaces, but without middleware or auth decorators visible in the manifest, the trust boundary sits at the network perimeter. The Kubernetes manifests in `k8s` suggest each agent can be deployed as an independent microservice, which would fragment the boundary into multiple HTTP entry points; however, the current substrate reflects a monolithic composition root in `app.py`, so the documented boundary is a single service until the deployment topology is finalized.

Concrete entry points, route signatures, and cloud-provider configuration variables are catalogued in **Reference > API Routes** and **Configuration > Environment Variables**; the persona prompt specifications driving agent behavior live in the **Codebase Guide > skills/agents** inventory.

## Actors

_No actor mapping detected (business-semantics agent did not run or no actors inferred)._

## External systems

_No external-system hints detected from environment configuration. The service may run entirely against in-process state, or external systems may be referenced through config shapes the heuristic did not match._

## Entry points

| Framework | Routes |
|---|---|
| `fastapi` | 11 |


---

**Related surfaces.** [Reference (every route)](../reference/index.md) · [Concepts (bounded contexts)](../concepts/index.md) · [Configuration](../configuration/index.md)
