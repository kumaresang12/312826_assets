"""LangGraph Agent -  agent-auditlogs-devops18-v1"""
import os
import uuid as _uuid
from pathlib import Path
from typing import TypedDict, Annotated, Sequence
from langgraph.graph import StateGraph, END
from langchain_core.messages import HumanMessage, AIMessage, SystemMessage, BaseMessage, ToolMessage
from langchain_litellm import ChatLiteLLM
from audit_setup import audit_logger, CANVAS_AGENT_ID, extract_user_uid

from langgraph.prebuilt import ToolNode, tools_condition
from web_search_tool import web_search

SYSTEM_INSTRUCTIONS = (Path(__file__).parent / "instructions.md").read_text(encoding="utf-8") if (Path(__file__).parent / "instructions.md").exists() else ""

class AgentState(TypedDict):
    messages: Annotated[Sequence[BaseMessage], lambda x, y: list(x) + list(y)]

tools = [web_search]

# Read LLM configuration from environment variables (set at runtime)
llm_proxy_url = os.environ.get("LLM_PROXY_URL", "http://localhost:4000")
llm_proxy_api_key = os.environ.get("LLM_PROXY_API_KEY", "")
llm = ChatLiteLLM(model="openai/bedrock-claude-sonnet-4-5", api_base=llm_proxy_url, api_key=llm_proxy_api_key, temperature=0.7)
llm_with_tools = llm.bind_tools(tools)

def agent_node(state: AgentState) -> dict:
    messages = [SystemMessage(content=SYSTEM_INSTRUCTIONS)] + list(state["messages"]) if SYSTEM_INSTRUCTIONS else list(state["messages"])
    response = llm_with_tools.invoke(messages)
    return {"messages": [response]}


def build_graph() -> StateGraph:
    graph = StateGraph(AgentState)
    graph.add_node("agent", agent_node)
    graph.add_node("tools", ToolNode(tools))
    graph.add_conditional_edges("agent", tools_condition)
    graph.add_edge("tools", "agent")
    graph.set_entry_point("agent")
    return graph.compile()

agent_graph = build_graph()

async def run_agent(
    query: str,
    session_id: str = None,
    token: str = None,
    history: list[dict] | None = None,
    task_id: _uuid.UUID | None = None,
) -> dict:
    
    _agent_uuid   = _uuid.UUID(CANVAS_AGENT_ID) if CANVAS_AGENT_ID else None
    _session_uuid = _uuid.UUID(session_id) if session_id else _uuid.uuid4()
    _user_uid     = extract_user_uid(token)

    _callbacks = []
    if audit_logger:
        try:
            from riai_audit.contrib.integrations.langchain import LangChainAuditCallback
            _callbacks.append(LangChainAuditCallback(
                logger=audit_logger,
                agent_id=_agent_uuid,
                session_id=_session_uuid,
                task_id=task_id,
                user_uid=_user_uid,
            ))
        except Exception as _e:
            import logging as _log
            _log.getLogger(__name__).warning("Audit callback init failed: %s", _e)
            audit_logger.emit(
                "audit.callback.failed",
                payload={"error": {"type": type(_e).__name__, "message": str(_e)}},
                agent_id=_agent_uuid,
                session_id=_session_uuid,
                task_id=task_id,
            )

    prior: list[BaseMessage] = []
    for msg in (history or []):
        if msg.get("role") == "user":
            prior.append(HumanMessage(content=msg.get("content", "")))
        elif msg.get("role") == "assistant":
            prior.append(AIMessage(content=msg.get("content", "")))
    result = await agent_graph.ainvoke(
        {"messages": prior + [HumanMessage(content=query)]},
        config={"callbacks": _callbacks} if _callbacks else {},
    )

    # Walk the message trace and pair each tool_call (on AIMessage) with its
    # matching ToolMessage so callers can see what each tool was asked and
    # what it returned. Useful for debugging RAG/EM via the network response.
    tool_calls: list[dict] = []
    tool_results_by_id: dict[str, str] = {}
    for msg in result["messages"]:
        if isinstance(msg, ToolMessage):
            tool_results_by_id[msg.tool_call_id] = str(msg.content)
    for msg in result["messages"]:
        if isinstance(msg, AIMessage):
            for tc in (getattr(msg, "tool_calls", None) or []):
                tc_id = tc.get("id") if isinstance(tc, dict) else getattr(tc, "id", None)
                tc_name = tc.get("name") if isinstance(tc, dict) else getattr(tc, "name", None)
                tc_args = tc.get("args") if isinstance(tc, dict) else getattr(tc, "args", None)
                tool_calls.append({
                    "id": tc_id,
                    "name": tc_name,
                    "args": tc_args,
                    "result": tool_results_by_id.get(tc_id, ""),
                })

    return {
        "response": result["messages"][-1].content,
        "tool_calls": tool_calls,
        "session_id": str(_session_uuid),  # exported so server.py uses the same session for its emit() calls
        "message_count": len(result["messages"]),
    }
