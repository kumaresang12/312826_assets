"""RemoteSession: per-request RPC channel layered onto SSE.

Agents call ``session.request_tool('read_file', {'path': ...})`` which emits a
``tool_request`` SSE frame to the client and parks a future. The client POSTs
the result to ``/sessions/{id}/tool-response`` which calls ``resolve_tool``.
"""

from __future__ import annotations

import asyncio
import json
import os
import secrets
import time
import uuid
from dataclasses import dataclass, field
from typing import Any, AsyncIterator, Awaitable, Callable

from .logger import create_logger

log = create_logger("session")

DEFAULT_TOOL_TIMEOUT_MS = int(os.environ.get("REMOTE_TOOL_TIMEOUT_MS", "60000"))
SESSION_IDLE_TTL_S = 30 * 60


@dataclass
class _Pending:
    future: asyncio.Future[str]
    name: str
    started_at: float


@dataclass
class RemoteSession:
    """One RPC channel per SSE request. Frames go out via ``frame_writer``."""

    frame_writer: Callable[[str], Awaitable[None]]
    id: str = field(default_factory=lambda: str(uuid.uuid4()))
    token: str = field(default_factory=lambda: secrets.token_urlsafe(24))
    writes: dict[str, str] = field(default_factory=dict)
    read_cache: dict[str, str] = field(default_factory=dict)
    allow_run_command: bool = False
    last_activity: float = field(default_factory=time.time)

    _pending: dict[str, _Pending] = field(default_factory=dict)
    _aborted: bool = False
    _abort_reason: str | None = None

    async def emit_session_event(self, tool_response_url: str) -> None:
        payload = {
            "sessionId": self.id,
            "sessionToken": self.token,
            "toolResponseUrl": tool_response_url,
        }
        await self.frame_writer(f"event: session\ndata: {json.dumps(payload)}\n\n")

    async def request_tool(
        self,
        name: str,
        args: dict[str, Any],
        timeout_ms: int | None = None,
    ) -> str:
        if self._aborted:
            raise RuntimeError(f"Session aborted: {self._abort_reason or 'unknown'}")
        timeout = (timeout_ms or DEFAULT_TOOL_TIMEOUT_MS) / 1000
        request_id = str(uuid.uuid4())
        fut: asyncio.Future[str] = asyncio.get_event_loop().create_future()
        self._pending[request_id] = _Pending(future=fut, name=name, started_at=time.time())
        try:
            await self.frame_writer(
                f"event: tool_request\ndata: {json.dumps({'requestId': request_id, 'name': name, 'args': args})}\n\n"
            )
        except Exception as err:
            self._pending.pop(request_id, None)
            raise err
        try:
            return await asyncio.wait_for(fut, timeout=timeout)
        except asyncio.TimeoutError:
            self._pending.pop(request_id, None)
            raise RuntimeError(f"Remote tool {name} timed out after {int(timeout * 1000)}ms")

    def resolve_tool(self, request_id: str, ok: bool, result: str | None, error: str | None) -> bool:
        entry = self._pending.pop(request_id, None)
        if entry is None:
            return False
        self.last_activity = time.time()
        if ok:
            entry.future.set_result(result or "")
        else:
            entry.future.set_exception(RuntimeError(error or "Remote tool failed"))
        return True

    def abort(self, reason: str = "session aborted") -> None:
        if self._aborted:
            return
        self._aborted = True
        self._abort_reason = reason
        for entry in self._pending.values():
            if not entry.future.done():
                entry.future.set_exception(RuntimeError(reason))
        self._pending.clear()


# ── Process-wide registry. Each service has its own. ─────────────────────────
_sessions: dict[str, RemoteSession] = {}


def register_session(session: RemoteSession) -> None:
    _sessions[session.id] = session


def get_session(session_id: str) -> RemoteSession | None:
    return _sessions.get(session_id)


def unregister_session(session_id: str) -> None:
    _sessions.pop(session_id, None)


async def reap_idle_sessions() -> None:
    """Background task: drop sessions idle longer than the TTL."""
    while True:
        await asyncio.sleep(5 * 60)
        cutoff = time.time() - SESSION_IDLE_TTL_S
        for sid, session in list(_sessions.items()):
            if session.last_activity < cutoff:
                session.abort("session idle TTL exceeded")
                _sessions.pop(sid, None)
