"""SSE helpers. Frames use ``event: <type>\\ndata: <json>\\n\\n``."""

from __future__ import annotations

import json
from typing import Any, AsyncIterator


def sse_event(event_type: str, payload: dict[str, Any]) -> str:
    return f"event: {event_type}\ndata: {json.dumps(payload, default=str)}\n\n"


def sse_data(payload: dict[str, Any]) -> str:
    return f"data: {json.dumps(payload, default=str)}\n\n"


SSE_HEADERS = {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    "Connection": "keep-alive",
    "X-Accel-Buffering": "no",
}


async def merge_streams(*streams: AsyncIterator[str]) -> AsyncIterator[str]:
    """Round-robin merge several async iterators of SSE frames."""
    import asyncio

    iters = [s.__aiter__() for s in streams]
    tasks = {asyncio.create_task(it.__anext__()): it for it in iters}
    while tasks:
        done, _ = await asyncio.wait(tasks.keys(), return_when=asyncio.FIRST_COMPLETED)
        for task in done:
            it = tasks.pop(task)
            try:
                yield task.result()
                tasks[asyncio.create_task(it.__anext__())] = it
            except StopAsyncIteration:
                pass
