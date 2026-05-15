"""Shared mechanics for an LLM tool-use loop against the LiteLLM OpenAI proxy."""

from __future__ import annotations

import json
from typing import Any, Awaitable, Callable

from .litellm_client import chat_completion
from .logger import create_logger
from .session import RemoteSession
from .tools import RemoteExecuteOptions, ToolCall, execute_tool_remote

log = create_logger("llm_loop")


async def one_round(
    *,
    model: str,
    system: str,
    messages: list[dict[str, Any]],
    tools: list[dict[str, Any]],
    temperature: float | None = None,
    max_tokens: int | None = None,
) -> dict[str, Any]:
    """Single chat-completions call. Returns the assistant `message` object."""
    full_messages: list[dict[str, Any]] = [{"role": "system", "content": system}, *messages]
    response = await chat_completion(
        messages=full_messages,
        model=model,
        tools=tools,
        temperature=temperature,
        max_tokens=max_tokens,
    )
    choice = response["choices"][0]
    return {
        "message": choice["message"],
        "finish_reason": choice.get("finish_reason"),
        "usage": response.get("usage"),
    }


def extract_tool_calls(message: dict[str, Any]) -> list[ToolCall]:
    out: list[ToolCall] = []
    for tc in message.get("tool_calls") or []:
        fn = tc.get("function", {})
        raw_args = fn.get("arguments") or "{}"
        try:
            inp = json.loads(raw_args) if isinstance(raw_args, str) else raw_args
        except json.JSONDecodeError:
            inp = {"_raw": raw_args}
        out.append(ToolCall(id=tc["id"], name=fn["name"], input=inp))
    return out


async def run_tool_call(
    call: ToolCall,
    session: RemoteSession,
    opts: RemoteExecuteOptions | None = None,
) -> dict[str, Any]:
    """Execute one tool call and return the {role: tool, ...} message to append."""
    result = await execute_tool_remote(call, session, opts)
    return {"role": "tool", "tool_call_id": call.id, "content": result}


ToolInterceptor = Callable[[ToolCall], Awaitable[str]]
# Map of tool name → local handler. When present, the handler is called instead
# of round-tripping to the client extension via RPC. In server-side mode all
# four filesystem/shell tools are served locally from the temp artifact dir.
LocalTools = dict[str, ToolInterceptor]


async def handle_tool_calls(
    calls: list[ToolCall],
    session: RemoteSession,
    *,
    opts: RemoteExecuteOptions | None = None,
    local_tools: LocalTools | None = None,
) -> list[dict[str, Any]]:
    """Execute tool calls in order.

    If ``local_tools`` contains an entry for a tool name, the local handler is
    called and the result is returned directly — no extension RPC. Tools not in
    ``local_tools`` (or when ``local_tools`` is None) fall through to the
    standard remote execution path."""
    results: list[dict[str, Any]] = []
    for call in calls:
        interceptor = (local_tools or {}).get(call.name)
        if interceptor is not None:
            content = await interceptor(call)
            results.append({"role": "tool", "tool_call_id": call.id, "content": content})
        else:
            results.append(await run_tool_call(call, session, opts))
    return results


def text_of(message: dict[str, Any]) -> str:
    """Concatenate the assistant message's textual content (LiteLLM returns str or list)."""
    content = message.get("content")
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        return "".join(b.get("text", "") for b in content if isinstance(b, dict))
    return ""
