"""Thin wrapper around LiteLLM. All services route LLM calls through this.

The LiteLLM proxy is expected on ``LITELLM_BASE_URL`` (default
http://litellm:4000) with master key in ``LITELLM_API_KEY``.
Use the OpenAI-compatible chat-completions interface.
"""

from __future__ import annotations

import os
from typing import Any, AsyncIterator

import httpx

from .logger import create_logger

log = create_logger("litellm")

LITELLM_BASE_URL = os.environ.get("LITELLM_PROXY_URL") or os.environ.get("LITELLM_BASE_URL", "http://litellm:4000")
LITELLM_API_KEY = os.environ.get("LITELLM_API_KEY", "sk-local-test")
DEFAULT_MODEL = os.environ.get("LITELLM_DEFAULT_MODEL") or os.environ.get("CODEGEN_MODEL", "claude-sonnet-4-6")

log.info("litellm client initialised", baseUrl=LITELLM_BASE_URL, model=DEFAULT_MODEL)


async def chat_completion(
    messages: list[dict[str, Any]],
    *,
    model: str | None = None,
    tools: list[dict[str, Any]] | None = None,
    tool_choice: str | dict[str, Any] | None = None,
    temperature: float | None = None,
    max_tokens: int | None = None,
    timeout: float = 300.0,
) -> dict[str, Any]:
    payload: dict[str, Any] = {
        "model": model or DEFAULT_MODEL,
        "messages": messages,
    }
    if tools:
        payload["tools"] = tools
    if tool_choice is not None:
        payload["tool_choice"] = tool_choice
    if temperature is not None:
        payload["temperature"] = temperature
    if max_tokens is not None:
        payload["max_tokens"] = max_tokens

    url = f"{LITELLM_BASE_URL}/v1/chat/completions"
    log.debug("litellm request", url=url, model=payload["model"], tools=len(tools or []), msgs=len(messages))
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            r = await client.post(
                url,
                json=payload,
                headers={"Authorization": f"Bearer {LITELLM_API_KEY}"},
            )
        if r.status_code != 200:
            log.error("litellm error", url=url, status=r.status_code, body=r.text[:500])
            raise RuntimeError(f"LiteLLM {r.status_code}: {r.text[:500]}")
        log.debug("litellm response ok", status=r.status_code, model=payload["model"])
        return r.json()
    except httpx.ConnectError as err:
        log.error("litellm connect error — check LITELLM_PROXY_URL", url=url, err=str(err))
        raise RuntimeError(f"Cannot connect to LiteLLM at {url} — check LITELLM_PROXY_URL in .env: {err}") from err
    except httpx.TimeoutException as err:
        log.error("litellm timeout", url=url, timeout=timeout, err=str(err))
        raise RuntimeError(f"LiteLLM request timed out after {timeout}s: {err}") from err


async def stream_chat_completion(
    messages: list[dict[str, Any]],
    *,
    model: str | None = None,
    tools: list[dict[str, Any]] | None = None,
    temperature: float | None = None,
    max_tokens: int | None = None,
    timeout: float = 300.0,
) -> AsyncIterator[dict[str, Any]]:
    """Streams chunks from /v1/chat/completions with stream=true."""
    import json as _json

    payload: dict[str, Any] = {
        "model": model or DEFAULT_MODEL,
        "messages": messages,
        "stream": True,
    }
    if tools:
        payload["tools"] = tools
    if temperature is not None:
        payload["temperature"] = temperature
    if max_tokens is not None:
        payload["max_tokens"] = max_tokens

    url = f"{LITELLM_BASE_URL}/v1/chat/completions"
    log.debug("litellm stream request", url=url, model=payload["model"], msgs=len(messages))
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            async with client.stream(
                "POST",
                url,
                json=payload,
                headers={"Authorization": f"Bearer {LITELLM_API_KEY}"},
            ) as r:
                r.raise_for_status()
                async for line in r.aiter_lines():
                    if not line or not line.startswith("data: "):
                        continue
                    data = line[6:]
                    if data.strip() == "[DONE]":
                        return
                    try:
                        yield _json.loads(data)
                    except Exception:
                        continue
    except httpx.ConnectError as err:
        log.error("litellm stream connect error — check LITELLM_PROXY_URL", url=url, err=str(err))
        raise RuntimeError(f"Cannot connect to LiteLLM at {url} — check LITELLM_PROXY_URL in .env: {err}") from err
    except httpx.TimeoutException as err:
        log.error("litellm stream timeout", url=url, timeout=timeout, err=str(err))
        raise RuntimeError(f"LiteLLM stream timed out after {timeout}s: {err}") from err
