# code-analyser-repo-4ejm8tdw — Architecture

This system is a **containerized single-service AI agent** — a LangGraph ReAct agent exposed over an A2A HTTP interface and deployed as an AWS Lambda or EKS container. The architectural style is neither a modular monolith nor a polyglot microservices mesh; it is a **single-process, single-responsibility service** with no internal layering detected (1 layer, 2 modules, 0 edges). This topology suggests either a skeletal service under initial construction or a tightly encapsulated agent where orchestration, tool invocation, and HTTP handling coexist within a unified composition root. The absence of inter-module edges and cycles indicates **zero structural coupling** at the granularity captured — a characteristic of services that lean on framework inversion-of-control (LangGraph's graph executor) rather than explicit internal module boundaries.

The substrate shows no layering violations, no cycles, and no fan-in hotspots, because there is effectively no call graph to violate. This is consistent with a **framework-driven agent pattern** where the bulk of complexity lives in declarative graph configuration and external tool integrations, not in a hand-rolled module hierarchy. Deployment as a Lambda or EKS container implies the service operates as a **stateless request processor** with side-effect surfaces confined to external tool calls and LLM invocations, not internal database writes or message queues.

Concrete component definitions, environment variables, and HTTP route specifications live in the **Reference** and **Configuration** sections; operational concerns (container image, runtime flags, observability) are detailed under **Operations**.

**Architecture style.** containerized single-service AI agent (LangGraph ReAct agent exposed over A2A HTTP, deployed as an AWS Lambda/EKS container)

## System diagram

_Architecture Mermaid not available — the diagram-generation agent did not run or had no input to emit. See `overview/architecture-diagram.md` for the text breakdown._

## Layers

_Topological layers, leaves first. Modules in layer 0 depend on nothing internal; deeper layers depend on shallower ones. Cyclic SCCs collapse to a single layer._

- **Layer 0** (1 module(s)): `.github`


---

**Related surfaces.** [Components](components.md) · [Overview / architecture-diagram](../overview/architecture-diagram.md)
