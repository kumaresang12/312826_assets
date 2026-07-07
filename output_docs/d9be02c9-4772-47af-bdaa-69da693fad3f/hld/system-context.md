# code-analyser-repo-wi3tidcg — System Context

The system boundary cuts through three integration surfaces: inbound REST routes (11 FastAPI endpoints in the root module), outbound AWS Bedrock calls for LLM inference, and the composition root at `services`, which orchestrates code generation, packaging, and deployment. Inside the boundary live seven agent personas—architect, business analyst, developer, scrum master, tester, UI developer, UX expert—each defined by prompt templates in `skills/agents` and wired through LangGraph flows in `agent.py`; outside sit the AWS primitives (S3, ECS Fargate, Lambda) that `services/cloud` abstracts behind `CloudStorageProvider` and `CloudDeploymentProvider` interfaces. This layering trades conceptual clarity for a hard dependency on AWS: the `services/cloud` module has the highest fan-in in the codebase, making cloud-provider swap costly despite the interface indirection.

The operational footprint reflects a microservice stance—`k8s` manifests deploy each agent as a separate pod behind nginx ingress—yet the composition root remains centralized in `services`, where `BuilderService`, `DeployerService`, and `GitLabPusher` fan out to the cloud abstraction. This hybrid creates a single internal choke point (the `services` layer) while distributing runtime load across agent pods. The platform assumes synchronous HTTP ingress and asynchronous downstream orchestration, with no hints of message queues or event buses in the substrate; all side effects flow through the service layer's direct AWS calls.

Concrete entry points, route definitions, and API contracts live in **Reference > API Endpoints** and the Bruno collections under `api-collection` and `bruno`. Cloud resource topology and provider bindings are detailed in **Operations > Cloud Infrastructure**. Agent prompt engineering and persona configurations sit in **Codebase Guide > skills/agents**.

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
