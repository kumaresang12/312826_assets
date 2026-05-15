"""HTTP surface for the builder service."""

from __future__ import annotations

import asyncio
import io
import os
import re
import shutil
import tempfile
import zipfile
from pathlib import Path as FsPath
from typing import Any

from .types import MigrationPlan
from ._shared.auth import require_api_key
from ._shared.logger import create_logger
from ._shared import minio_client
from ._shared.session import (
    RemoteSession,
    get_session,
    register_session,
    unregister_session,
)
from ._shared.sse import SSE_HEADERS, sse_event
from fastapi import APIRouter, Depends, HTTPException, Path, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from .agent import run_builder_agent

log = create_logger("builder:routes")
router = APIRouter()

# Reachable IP of the machine running this builder. The tester uses
# f"http://{BUILDER_HOST_IP}:{app_port}" to curl the running app container.
BUILDER_HOST_IP = os.environ.get("BUILDER_HOST_IP", "172.17.0.1")

# Matches the first host:container port mapping in a compose file —
# e.g. - "8000:8000" or - '3000:3000'.
_PORT_MAPPING_RE = re.compile(r'["\'](\d+):\d+["\']')


def _extract_app_port(read_cache: dict[str, str]) -> int | None:
    """Find the first docker-compose.yml in read_cache and pull the host port
    from the first ``"HOST:CONTAINER"`` mapping. Returns None on no match."""
    for path, content in read_cache.items():
        if path.endswith("docker-compose.yml") or path.endswith("docker-compose.yaml"):
            match = _PORT_MAPPING_RE.search(content)
            if match:
                return int(match.group(1))
    return None


class BuildRequest(BaseModel):
    plan: MigrationPlan
    specFiles: dict[str, str] | None = None
    allowRunCommand: bool | None = True
    # MinIO object key of the zip codegen uploaded. When present, the builder
    # pulls the zip, extracts it to a per-build temp dir, and pre-seeds the
    # session read cache with each file's contents so any read_file tool call
    # from the agent short-circuits. Command execution still flows to the
    # extension via tool RPC — only the file transport changes.
    artifactId: str | None = None


class ToolResponseBody(BaseModel):
    requestId: str
    ok: bool
    result: str | None = None
    error: str | None = None


@router.get("/health")
async def health() -> dict[str, Any]:
    return {"status": "ok", "service": "builder"}


@router.post("/build", dependencies=[Depends(require_api_key)])
async def build(req: Request, body: BuildRequest) -> StreamingResponse:
    queue: asyncio.Queue[str | None] = asyncio.Queue()

    async def write_frame(frame: str) -> None:
        await queue.put(frame)

    async def on_update(event_type: str, payload: dict[str, Any]) -> None:
        await write_frame(sse_event(event_type, {"type": event_type, **payload}))

    session = RemoteSession(frame_writer=write_frame)
    session.allow_run_command = bool(body.allowRunCommand)
    if body.specFiles:
        for path, content in body.specFiles.items():
            session.read_cache[path] = content
    register_session(session)

    async def worker() -> None:
        artifact_dir: str | None = None
        try:
            await session.emit_session_event(f"/sessions/{session.id}/tool-response")

            # ── Pull + extract the codegen artifact from MinIO ───────────────
            # The zip contains every spec + generated file under workspace-
            # relative paths. We extract into a temp dir (preserved for the
            # lifetime of the build for any tool that wants a real path) and
            # also pre-seed the session read cache so read_file tool calls
            # short-circuit. Command execution still flows to the extension
            # via tool RPC — only the file transport changes.
            if body.artifactId:
                try:
                    await on_update(
                        "status",
                        {"content": f"Downloading artifact {body.artifactId} from MinIO…"},
                    )
                    payload = await asyncio.to_thread(minio_client.download, body.artifactId)
                    artifact_dir = tempfile.mkdtemp(prefix="construct-build-")
                    extracted = 0
                    with zipfile.ZipFile(io.BytesIO(payload)) as zf:
                        zf.extractall(artifact_dir)
                        for info in zf.infolist():
                            if info.is_dir():
                                continue
                            rel = info.filename
                            full = FsPath(artifact_dir) / rel
                            try:
                                session.read_cache[rel] = full.read_text(encoding="utf-8")
                            except (UnicodeDecodeError, OSError):
                                # Binary or unreadable — leave it on disk only;
                                # the agent's tools are text-oriented anyway.
                                pass
                            extracted += 1
                    await on_update(
                        "status",
                        {"content": f"Artifact extracted: {extracted} files at {artifact_dir}"},
                    )
                except Exception as err:
                    log.warn("artifact download/extract failed", err=str(err))
                    await on_update(
                        "status",
                        {"content": f"Artifact download failed: {err}"},
                    )

            succeeded, cmd_outputs = await run_builder_agent(
                plan=body.plan,
                session=session,
                on_update=on_update,
                artifact_dir=artifact_dir,
                artifact_id=body.artifactId,
            )

            # ── Push updated artifact back to MinIO ──────────────────────────
            # The builder agent writes Dockerfile + docker-compose.yml into its
            # temp dir. These files must be in the zip the tester downloads so
            # it can run `docker compose ps` and `docker compose run --rm test`.
            # We re-zip session.read_cache (which contains all original files
            # plus everything intercept_write added) and overwrite the same key.
            if succeeded and body.artifactId and artifact_dir:
                try:
                    buf = io.BytesIO()
                    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
                        for path, content in session.read_cache.items():
                            zf.writestr(path, content)
                    await on_update("status", {"content": "Pushing updated artifact to MinIO…"})
                    await asyncio.to_thread(minio_client.upload, body.artifactId, buf.getvalue())
                except Exception as err:
                    log.warn("updated artifact push failed", err=str(err))
                    await on_update("status", {"content": f"Warning: updated artifact push failed: {err}"})

            app_url: str | None = None
            if succeeded:
                port = _extract_app_port(session.read_cache)
                if port is not None:
                    app_url = f"http://{BUILDER_HOST_IP}:{port}"
                    log.info("builder: app reachable", appUrl=app_url)

            await write_frame(
                sse_event("result", {
                    "type": "result",
                    "data": {
                        "succeeded": succeeded,
                        # URL the tester (and end user) can curl to reach the
                        # running app container. None for batch jobs / failures.
                        "appUrl": app_url,
                        # Last 5 command outputs on failure so the fix agent has
                        # concrete error context without overwhelming the payload.
                        "buildErrors": cmd_outputs[-5:] if not succeeded else [],
                    },
                })
            )
        except asyncio.CancelledError:
            raise
        except Exception as err:
            log.error("build error", err=str(err))
            await write_frame(
                sse_event("result", {
                    "type": "result",
                    "data": {
                        "succeeded": False,
                        "buildErrors": [{"command": "", "output": str(err)}],
                    },
                })
            )
        finally:
            await write_frame(sse_event("stream_end", {"type": "stream_end"}))
            session.abort("build complete")
            unregister_session(session.id)
            if artifact_dir:
                shutil.rmtree(artifact_dir, ignore_errors=True)
            await queue.put(None)

    async def stream() -> Any:
        task = asyncio.create_task(worker())
        try:
            while True:
                if await req.is_disconnected():
                    task.cancel()
                    session.abort("client disconnected")
                    break
                try:
                    frame = await asyncio.wait_for(queue.get(), timeout=15)
                except asyncio.TimeoutError:
                    yield ": keep-alive\n\n"
                    continue
                if frame is None:
                    break
                yield frame
        finally:
            if not task.done():
                task.cancel()
            try:
                await task
            except (asyncio.CancelledError, Exception):
                pass

    return StreamingResponse(stream(), headers=SSE_HEADERS, media_type="text/event-stream")


@router.post("/sessions/{session_id}/tool-response", status_code=204, dependencies=[Depends(require_api_key)])
async def tool_response(
    request: Request,
    session_id: str = Path(...),
    body: ToolResponseBody = ...,
) -> None:
    session = get_session(session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found or expired")
    provided = request.headers.get("x-session-token")
    if not provided or provided != session.token:
        raise HTTPException(status_code=401, detail="Invalid X-Session-Token")
    if not session.resolve_tool(body.requestId, body.ok, body.result, body.error):
        raise HTTPException(status_code=410, detail="Unknown or expired requestId")
