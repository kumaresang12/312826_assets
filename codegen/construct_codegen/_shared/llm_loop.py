"""Shared mechanics for an LLM tool-use loop against the LiteLLM OpenAI proxy."""

from __future__ import annotations

import asyncio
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


WriteInterceptor = Callable[[ToolCall], Awaitable[str]]


async def handle_tool_calls(
    calls: list[ToolCall],
    session: RemoteSession,
    *,
    opts: RemoteExecuteOptions | None = None,
    write_interceptor: WriteInterceptor | None = None,
) -> list[dict[str, Any]]:
    """Execute tool calls in parallel where safe. ``write_interceptor`` short-circuits
    write_file so the caller can capture content instead of round-tripping to the client.
    write_file calls are always run sequentially to preserve spec write order."""

    async def _execute(call: ToolCall) -> dict[str, Any]:
        if call.name == "write_file" and write_interceptor is not None:
            content = await write_interceptor(call)
            return {"role": "tool", "tool_call_id": call.id, "content": content}
        return await run_tool_call(call, session, opts)

    # Separate write_file calls (must be sequential) from reads (can be parallel)
    reads = [c for c in calls if c.name != "write_file"]
    writes = [c for c in calls if c.name == "write_file"]

    # Execute all read-like calls concurrently
    read_results: dict[str, dict[str, Any]] = {}
    if reads:
        parallel_results = await asyncio.gather(*[_execute(c) for c in reads])
        for call, result in zip(reads, parallel_results):
            read_results[call.id] = result
        log.debug("parallel tool calls completed", count=len(reads))

    # Execute write_file calls sequentially
    write_results: dict[str, dict[str, Any]] = {}
    for call in writes:
        write_results[call.id] = await _execute(call)

    # Reconstruct results in original call order
    combined = {**read_results, **write_results}
    return [combined[call.id] for call in calls]


def text_of(message: dict[str, Any]) -> str:
    """Concatenate the assistant message's textual content (LiteLLM returns str or list)."""
    content = message.get("content")
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        return "".join(b.get("text", "") for b in content if isinstance(b, dict))
    return ""
