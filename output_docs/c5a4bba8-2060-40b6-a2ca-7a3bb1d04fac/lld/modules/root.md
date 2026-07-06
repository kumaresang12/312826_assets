# Module — `.` (LLD)

The `.` module is the composition root for a knowledge-base retrieval agent service, exposing an Agent-to-Agent HTTP API via FastAPI and delegating research queries to a LangGraph ReAct agent. Its public surface—`app`, `handler`, `AgentState`, `agent_node`, `build_graph`, `run_agent`, `search_knowledge_base`—includes both the server entry point and the graph-building primitives that orchestrate LLM reasoning and tool invocation against an enterprise knowledge base. The service packages as an AWS Lambda container with a Mangum `handler`, and the `manifest.json` and `instructions.md` files define its agent identity and research behavior.

The substrate shows zero fan-in and zero fan-out, confirming this is a leaf module with no internal collaborators: all dependencies are external packages (`langchain_litellm`, `langgraph`, `fastapi`). The public surface includes graph-building functions (`build_graph`, `agent_node`) alongside the service entry points, which suggests the module exposes more internal machinery than a typical service boundary would—callers can compose their own graph or invoke `run_agent` directly. The single tool, `em_tool.py`, handles authenticated knowledge-base search with optional Keycloak OBO token exchange, making the agent's side-effect surface narrow and auditable.

For a file-level view of the server, agent graph, and tool implementations, see the Codebase Guide entry for `.`.

_Domain hint: `Enterprise knowledge-base retrieval / research AI agent (A2A protocol, AWS Lambda deployment)`_

## Responsibility

This module is the root of a Knowledgebase Retriever Agent service — a containerized AI agent that exposes an Agent-to-Agent (A2A) HTTP API for performing research queries against an enterprise knowledge base. It composes a FastAPI/Starlette server (`server.py`) that delegates to a LangGraph-based ReAct agent (`agent.py`) which uses an LLM via `langchain_litellm` and a single tool (`em_tool.py`) for authenticated knowledge-base search with optional Keycloak OBO token exchange. The module is packaged as an AWS Lambda container (`Dockerfile`, with a Mangum `handler`) and described by `manifest.json` and `instructions.md` which define the agent's identity and research-oriented behavior. The graph reports this as an isolated module with no internal fan-in/fan-out, indicating it is a standalone deployable service rather than a shared library.

## At a glance

| Dimension | Value |
|---|---|
| Files | 0 |
| Public surface | 7 symbol(s) |
| Collaborators | 0 |
| Fan-in | 0 module(s) |
| Fan-out | 0 module(s) |

## Public surface

- `app`
- `handler`
- `AgentState`
- `agent_node`
- `build_graph`
- `run_agent`
- `search_knowledge_base`


---

**Related surfaces.** [Codebase Guide entry](../../guide/modules/root.md) · [LLD overview](../index.md) · [HLD Components](../../hld/components.md)
