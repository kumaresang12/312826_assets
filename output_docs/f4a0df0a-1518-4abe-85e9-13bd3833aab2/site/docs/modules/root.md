# Module — `.`

_Domain hint: `Enterprise knowledge-base retrieval / research AI agent (A2A protocol, AWS Lambda deployment)`_

## Responsibility

This module is the root of a Knowledgebase Retriever Agent service — a containerized AI agent that exposes an Agent-to-Agent (A2A) HTTP API for performing research queries against an enterprise knowledge base. It composes a FastAPI/Starlette server (`server.py`) that delegates to a LangGraph-based ReAct agent (`agent.py`) which uses an LLM via `langchain_litellm` and a single tool (`em_tool.py`) for authenticated knowledge-base search with optional Keycloak OBO token exchange. The module is packaged as an AWS Lambda container (`Dockerfile`, with a Mangum `handler`) and described by `manifest.json` and `instructions.md` which define the agent's identity and research-oriented behavior. The graph reports this as an isolated module with no internal fan-in/fan-out, indicating it is a standalone deployable service rather than a shared library.

## Public surface

- `app`
- `handler`
- `AgentState`
- `agent_node`
- `build_graph`
- `run_agent`
- `search_knowledge_base`

---

See also: [Modules index](index.md) — every module in this run.
