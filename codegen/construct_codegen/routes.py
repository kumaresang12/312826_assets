"""HTTP surface for the codegen service.

POST /codegen                       — SSE: plan → awaitApproval → code stream
POST /codegen/{id}/approve          — paired approval handshake
POST /sessions/{id}/tool-response   — remote-client RPC reply
GET  /health
"""

from __future__ import annotations

import asyncio
import json
import os
import uuid
from typing import Any, Literal

from ._shared.auth import require_api_key
from ._shared.docs import build_extra_context
from ._shared.logger import create_logger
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

from .code import run_code_mode
from .plan import run_plan_mode
from .types import GeneratedFile, MigrationPlan

log = create_logger("codegen:routes")
router = APIRouter()

DEFAULT_CONCURRENCY = int(os.environ.get("CODEGEN_CONCURRENCY", "3"))

# codegen_id → asyncio.Future[ApprovalDecision] (the user's approval decision)
#
# The future is replaced on every revision round: each ``awaitApproval`` event
# creates a fresh future and stores it under the same codegen_id so the
# extension's POST URL stays stable across rounds.
ApprovalDecision = dict[str, Any]  # {"decision": "approve"|"feedback"|"cancel", "feedback": str|None}
codegen_approvals: dict[str, asyncio.Future[ApprovalDecision]] = {}


class CodegenRequest(BaseModel):
    prompt: str
    task_type: str | None = "migration"
    spec_doc: str | None = None
    supporting_docs: list[str] | None = None
    concurrency: int | None = None
    allowRunCommand: bool | None = False


class ToolResponseBody(BaseModel):
    requestId: str
    ok: bool
    result: str | None = None
    error: str | None = None


class ApproveBody(BaseModel):
    """User decision on the current plan revision.

    - ``approve`` — persist files (extension-side) and proceed to code gen.
    - ``feedback`` — re-run the plan agent with ``feedback`` appended to the
      conversation; a fresh plan + awaitApproval pair will be re-emitted.
    - ``cancel`` — end the codegen flow without persisting anything.
    """

    decision: Literal["approve", "feedback", "cancel"]
    feedback: str | None = None


@router.get("/health")
async def health() -> dict[str, Any]:
    return {"status": "ok", "service": "codegen"}


@router.post("/codegen", dependencies=[Depends(require_api_key)])
async def codegen(req: Request, body: CodegenRequest) -> StreamingResponse:
    task_mode = (
        "greenfield" if body.task_type == "greenfield"
        else "enhancement" if body.task_type == "enhancement"
        else "migration"
    )
    concurrency = max(1, min(8, body.concurrency or DEFAULT_CONCURRENCY))
    log.info(
        "codegen request received",
        taskMode=task_mode,
        concurrency=concurrency,
        promptChars=len(body.prompt),
        hasSpecDoc=body.spec_doc is not None,
        supportingDocs=len(body.supporting_docs or []),
    )

    queue: asyncio.Queue[str | None] = asyncio.Queue()

    async def write_frame(frame: str) -> None:
        # Log named SSE events at debug level
        for line in frame.splitlines():
            if line.startswith("event: "):
                log.debug("sse frame queued", codegenId=codegen_id, event=line[7:])
                break
        await queue.put(frame)

    async def on_update(event_type: str, payload: dict[str, Any]) -> None:
        _preview = {k: (v[:120] if isinstance(v, str) and len(v) > 120 else v) for k, v in payload.items()}
        log.debug("sse event", codegenId=codegen_id, event=event_type, payload=_preview)
        await write_frame(sse_event(event_type, {"type": event_type, **payload}))

    # All task modes (migration, enhancement, greenfield) create a session.
    # Greenfield has no source codebase to read, but the session is still needed
    # so the client workspace receives generated files and spec files can be
    # round-tripped via the normal RPC channel.
    session = RemoteSession(frame_writer=write_frame)
    session.allow_run_command = bool(body.allowRunCommand)
    register_session(session)

    codegen_id = str(uuid.uuid4())

    async def worker() -> None:
        try:
            log.info("codegen worker started", codegenId=codegen_id, taskMode=task_mode, sessionId=session.id)
            await session.emit_session_event(f"/sessions/{session.id}/tool-response")

            await write_frame(
                sse_event(
                    "codegen_init",
                    {"type": "codegen_init", "codegenId": codegen_id, "approveUrl": f"/codegen/{codegen_id}/approve"},
                )
            )

            extra_context = await build_extra_context(body.spec_doc, body.supporting_docs, session)

            # ── 1. Plan ── revisions loop ─────────────────────────────────────
            # Each iteration: run (or re-run with feedback) the plan agent,
            # emit ``plan`` + ``awaitApproval``, await the user's decision.
            # Loop ends on "approve" (proceed to code gen) or "cancel" (exit).
            plan_result = await run_plan_mode(
                user_prompt=body.prompt,
                plan_mode=task_mode,
                session=session,  # type: ignore[arg-type] — greenfield path doesn't actually need session
                on_update=on_update,
                extra_context=extra_context,
            )

            while True:
                await write_frame(
                    sse_event(
                        "plan",
                        {
                            "type": "plan",
                            "data": {
                                "plan": plan_result.plan.model_dump(),
                                "markdown": plan_result.markdown,
                                "specFiles": plan_result.spec_files,
                            },
                        },
                    )
                )

                approval_future: asyncio.Future[ApprovalDecision] = asyncio.get_event_loop().create_future()
                codegen_approvals[codegen_id] = approval_future

                await write_frame(
                    sse_event(
                        "awaitApproval",
                        {"type": "awaitApproval", "codegenId": codegen_id, "approveUrl": f"/codegen/{codegen_id}/approve"},
                    )
                )
                try:
                    decision = await approval_future
                finally:
                    codegen_approvals.pop(codegen_id, None)

                kind = decision.get("decision")
                if kind == "approve":
                    break
                if kind == "cancel":
                    await write_frame(sse_event("result", {"type": "result", "status": "cancelled"}))
                    return
                if kind == "feedback":
                    feedback = (decision.get("feedback") or "").strip()
                    if not feedback:
                        # Defensive: empty feedback would loop forever. Treat
                        # as cancel so the user can retry from scratch.
                        await write_frame(sse_event("result", {"type": "result", "status": "cancelled"}))
                        return
                    plan_result = await run_plan_mode(
                        user_prompt=body.prompt,
                        plan_mode=task_mode,
                        session=session,  # type: ignore[arg-type]
                        on_update=on_update,
                        extra_context=extra_context,
                        prior_messages=plan_result.messages,
                        feedback=feedback,
                    )
                    continue
                # Unknown decision — treat as cancel.
                await write_frame(sse_event("result", {"type": "result", "status": "cancelled"}))
                return

            log.info("plan approved — starting code generation", codegenId=codegen_id, planFiles=len(plan_result.plan.files))

            # Emit all spec files now that the user has approved the plan.
            for path, content in plan_result.spec_files.items():
                await write_frame(
                    sse_event(
                        "spec_file",
                        {"type": "spec_file", "path": path, "content": content, "size": len(content.encode("utf-8"))},
                    )
                )
                log.debug("spec_file emitted post-approval", codegenId=codegen_id, path=path)

            # Pre-seed read_cache with planner-authored specs so code agent can read them.
            for path, content in plan_result.spec_files.items():
                session.read_cache[path] = content

            # ── 3. Parallel code generation ───────────────────────────────────
            plan: MigrationPlan = plan_result.plan
            queue_files = list(plan.files)
            output_files: dict[str, str] = {}
            errors: list[dict[str, str]] = []
            skipped: list[str] = []
            sem = asyncio.Semaphore(concurrency)
            file_idx = 0
            idx_lock = asyncio.Lock()

            async def file_worker() -> None:
                nonlocal file_idx
                while True:
                    async with idx_lock:
                        if file_idx >= len(queue_files):
                            return
                        f = queue_files[file_idx]
                        file_idx += 1
                    if f.targetPath in output_files:
                        continue

                    if (f.action or "convert") == "copy" and f.sourcePath and session:
                        try:
                            content = await session.request_tool("read_file", {"path": f.sourcePath})
                        except Exception:
                            skipped.append(f.targetPath)
                            continue
                        output_files[f.targetPath] = content
                        await write_frame(
                            sse_event(
                                "file_generated",
                                {"type": "file_generated", "path": f.targetPath, "size": len(content.encode("utf-8")), "content": content},
                            )
                        )
                        continue

                    async with sem:
                        try:
                            generated: list[GeneratedFile] = await run_code_mode(
                                plan=plan,
                                file=f,
                                session=session,  # type: ignore[arg-type]
                                on_update=on_update,
                                spec_files=plan_result.spec_files,
                            )
                            for g in generated:
                                if g.targetPath in output_files:
                                    continue
                                output_files[g.targetPath] = g.code
                                await write_frame(
                                    sse_event(
                                        "file_generated",
                                        {
                                            "type": "file_generated",
                                            "path": g.targetPath,
                                            "size": len(g.code.encode("utf-8")),
                                            "content": g.code,
                                        },
                                    )
                                )
                        except Exception as err:
                            errors.append({"path": f.targetPath, "error": str(err)})
                            await write_frame(
                                sse_event("error", {"type": "error", "content": str(err), "path": f.targetPath})
                            )

            await asyncio.gather(*(file_worker() for _ in range(concurrency)))

            status = "success" if output_files else "failure"
            result_payload: dict[str, Any] = {
                "type": "result",
                "status": status,
                "fileCount": len(output_files),
                "files": list(output_files.keys()),
                "skipped": skipped,
                "errors": errors,
            }
            if status == "failure" and errors:
                result_payload["error"] = errors[0]["error"]
            await write_frame(sse_event("result", result_payload))

        except asyncio.CancelledError:
            log.info("codegen cancelled", codegenId=codegen_id)
            raise
        except Exception as err:
            import traceback
            log.error("codegen error", codegenId=codegen_id, err=str(err), traceback=traceback.format_exc())
            await write_frame(sse_event("result", {"type": "result", "status": "failure", "error": str(err)}))
        finally:
            await write_frame(sse_event("stream_end", {"type": "stream_end"}))
            session.abort("codegen complete")
            unregister_session(session.id)
            fut = codegen_approvals.pop(codegen_id, None)
            if fut and not fut.done():
                fut.set_result({"decision": "cancel", "feedback": None})
            await queue.put(None)  # sentinel — closes the generator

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
                    # keep-alive ping so reverse proxies don't kill the SSE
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


@router.post("/codegen/{codegen_id}/approve", status_code=204, dependencies=[Depends(require_api_key)])
async def codegen_approve(codegen_id: str = Path(...), body: ApproveBody = ...) -> None:
    fut = codegen_approvals.get(codegen_id)
    if fut is None or fut.done():
        raise HTTPException(status_code=404, detail="Codegen not found or already resolved")
    fut.set_result({"decision": body.decision, "feedback": body.feedback})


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
