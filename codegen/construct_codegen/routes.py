"""HTTP surface for the codegen service.

POST /codegen                       — SSE: plan → awaitApproval → code stream
POST /codegen/{id}/approve          — paired approval handshake
POST /codegen/{id}/fix-signal       — journey orchestrator sends fix / proceed
POST /sessions/{id}/tool-response   — remote-client RPC reply
GET  /health
"""

from __future__ import annotations

import asyncio
import io
import json
import os
import uuid
import zipfile
from typing import Any, Literal

from ._shared.auth import require_api_key
from ._shared.docs import build_extra_context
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

from .code import run_code_mode
from .fix import run_fix_mode
from .plan import run_plan_mode
from .types import GeneratedFile, MigrationPlan

log = create_logger("codegen:routes")
router = APIRouter()

DEFAULT_CONCURRENCY = int(os.environ.get("CODEGEN_CONCURRENCY", "3"))
MAX_FIX_ATTEMPTS = int(os.environ.get("CODEGEN_MAX_FIX_ATTEMPTS", "3"))

# codegen_id → asyncio.Future[ApprovalDecision]
ApprovalDecision = dict[str, Any]
codegen_approvals: dict[str, asyncio.Future[ApprovalDecision]] = {}

# codegen_id → asyncio.Queue[FixSignal]
# Populated after initial code-gen succeeds. The journey orchestrator puts
# {"type": "fix", ...} or {"type": "proceed"} to drive the fix loop.
FixSignal = dict[str, Any]
codegen_fix_gates: dict[str, asyncio.Queue[FixSignal]] = {}


class CodegenRequest(BaseModel):
    prompt: str
    task_type: str | None = "migration"
    spec_doc: str | None = None
    supporting_docs: list[str] | None = None
    concurrency: int | None = None
    allowRunCommand: bool | None = False
    journey_id: str | None = None


class ToolResponseBody(BaseModel):
    requestId: str
    ok: bool
    result: str | None = None
    error: str | None = None


class ApproveBody(BaseModel):
    decision: Literal["approve", "feedback", "cancel"]
    feedback: str | None = None


class FixSignalBody(BaseModel):
    """Sent by the journey orchestrator to drive the codegen fix loop.

    type="fix"     — run a fix pass with the supplied errors and optional
                     human guidance, then push an updated zip to Minio.
    type="proceed" — all phases passed; close the session and end the stream.
    """

    type: Literal["proceed", "fix"]
    errors: list[dict[str, Any]] | None = None
    phase: str | None = None        # "build" | "test"
    guidance: str | None = None     # human-in-the-loop text, if any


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
        for line in frame.splitlines():
            if line.startswith("event: "):
                log.debug("sse frame queued", codegenId=codegen_id, event=line[7:])
                break
        await queue.put(frame)

    async def on_update(event_type: str, payload: dict[str, Any]) -> None:
        _preview = {k: (v[:120] if isinstance(v, str) and len(v) > 120 else v) for k, v in payload.items()}
        log.debug("sse event", codegenId=codegen_id, event=event_type, payload=_preview)
        await write_frame(sse_event(event_type, {"type": event_type, **payload}))

    session = RemoteSession(frame_writer=write_frame)
    session.allow_run_command = bool(body.allowRunCommand)
    register_session(session)

    codegen_id = str(uuid.uuid4())

    async def worker() -> None:
        # fix_gates entry is cleaned up in its own try/finally below.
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
            plan_result = await run_plan_mode(
                user_prompt=body.prompt,
                plan_mode=task_mode,
                session=session,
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
                        await write_frame(sse_event("result", {"type": "result", "status": "cancelled"}))
                        return
                    plan_result = await run_plan_mode(
                        user_prompt=body.prompt,
                        plan_mode=task_mode,
                        session=session,
                        on_update=on_update,
                        extra_context=extra_context,
                        prior_messages=plan_result.messages,
                        feedback=feedback,
                    )
                    continue
                await write_frame(sse_event("result", {"type": "result", "status": "cancelled"}))
                return

            log.info("plan approved — starting code generation", codegenId=codegen_id, planFiles=len(plan_result.plan.files))

            # Emit all spec files now that the plan is approved.
            for path, content in plan_result.spec_files.items():
                await write_frame(
                    sse_event(
                        "spec_file",
                        {"type": "spec_file", "path": path, "content": content, "size": len(content.encode("utf-8"))},
                    )
                )
                log.debug("spec_file emitted post-approval", codegenId=codegen_id, path=path)

            for path, content in plan_result.spec_files.items():
                session.read_cache[path] = content

            # ── 2. Parallel code generation ───────────────────────────────────
            plan: MigrationPlan = plan_result.plan
            queue_files = list(plan.files)
            output_files: dict[str, str] = {}
            gen_errors: list[dict[str, str]] = []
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
                                session=session,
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
                            gen_errors.append({"path": f.targetPath, "error": str(err)})
                            await write_frame(
                                sse_event("error", {"type": "error", "content": str(err), "path": f.targetPath})
                            )

            await asyncio.gather(*(file_worker() for _ in range(concurrency)))

            if not output_files:
                # Code generation produced nothing — emit failure and exit.
                result_payload: dict[str, Any] = {
                    "type": "result",
                    "status": "failure",
                    "fileCount": 0,
                    "files": [],
                    "artifactId": None,
                    "skipped": skipped,
                    "errors": gen_errors,
                    "error": gen_errors[0]["error"] if gen_errors else "No files generated",
                }
                await write_frame(sse_event("result", result_payload))
                return

            # ── 3. Zip + push to MinIO ────────────────────────────────────────
            minio_key = body.journey_id or codegen_id
            artifact_id: str | None = None
            try:
                buf = io.BytesIO()
                with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
                    for path, content in plan_result.spec_files.items():
                        zf.writestr(path, content)
                    for path, content in output_files.items():
                        zf.writestr(path, content)
                await write_frame(sse_event("status", {"type": "status", "content": "Uploading artifact to MinIO…"}))
                await asyncio.to_thread(minio_client.ensure_bucket)
                await asyncio.to_thread(minio_client.upload, minio_key, buf.getvalue())
                artifact_id = minio_key
                await write_frame(sse_event("status", {"type": "status", "content": f"Artifact uploaded: {artifact_id}"}))
            except Exception as err:
                log.error("artifact upload failed — cannot proceed with fix loop", err=str(err))
                await write_frame(sse_event("status", {"type": "status", "content": f"Artifact upload failed: {err}"}))
                result_payload = {
                    "type": "result",
                    "status": "failure",
                    "fileCount": len(output_files),
                    "files": list(output_files.keys()),
                    "artifactId": None,
                    "skipped": skipped,
                    "errors": gen_errors,
                    "error": f"MinIO upload failed: {err}",
                }
                await write_frame(sse_event("result", result_payload))
                return

            # ── 4. Emit codegen_code_complete — session stays open ────────────
            # The journey orchestrator now drives builder + tester. This worker
            # parks in the fix loop below, ready to receive fix signals.
            await write_frame(
                sse_event(
                    "codegen_code_complete",
                    {
                        "type": "codegen_code_complete",
                        "artifactId": artifact_id,
                        "fileCount": len(output_files),
                        "files": list(output_files.keys()),
                    },
                )
            )
            log.info(
                "codegen_code_complete emitted — entering fix loop",
                codegenId=codegen_id,
                artifactId=artifact_id,
                fileCount=len(output_files),
            )

            # ── 5. Fix loop ───────────────────────────────────────────────────
            # Waits for signals from the journey orchestrator:
            #   {"type": "fix",     "errors": [...], "phase": "build"|"test", "guidance": str|None}
            #   {"type": "proceed"} — all phases passed, close session.
            fix_queue: asyncio.Queue[FixSignal] = asyncio.Queue()
            codegen_fix_gates[codegen_id] = fix_queue
            auto_fix_attempts = 0
            current_artifact_id = artifact_id

            try:
                while True:
                    signal = await fix_queue.get()
                    sig_type = signal.get("type")

                    if sig_type == "proceed":
                        log.info("fix loop: proceed received — closing session", codegenId=codegen_id)
                        break

                    if sig_type == "fix":
                        phase = signal.get("phase") or "build"
                        errors: list[dict[str, Any]] = signal.get("errors") or []
                        guidance: str | None = signal.get("guidance")

                        # Escalate to human-in-the-loop when auto attempts are
                        # exhausted AND no guidance was provided.
                        if auto_fix_attempts >= MAX_FIX_ATTEMPTS and not guidance:
                            log.info(
                                "fix loop: max auto attempts reached — emitting human_in_loop",
                                codegenId=codegen_id,
                                autoAttempts=auto_fix_attempts,
                                phase=phase,
                            )
                            await write_frame(
                                sse_event(
                                    "human_in_loop",
                                    {
                                        "type": "human_in_loop",
                                        "phase": phase,
                                        "autoAttempts": auto_fix_attempts,
                                        "lastErrors": errors,
                                    },
                                )
                            )
                            # Keep waiting — user guidance will arrive as another "fix" signal.
                            continue

                        # Human guidance resets the consecutive-auto-failure counter so
                        # the model gets a fresh run of MAX_FIX_ATTEMPTS after guidance.
                        if guidance:
                            auto_fix_attempts = 0
                        auto_fix_attempts += 1

                        await write_frame(
                            sse_event(
                                "fix_started",
                                {
                                    "type": "fix_started",
                                    "attempt": auto_fix_attempts,
                                    "phase": phase,
                                    "errorCount": len(errors),
                                },
                            )
                        )

                        try:
                            fixed = await run_fix_mode(
                                plan=plan,
                                output_files=output_files,
                                spec_files=plan_result.spec_files,
                                errors=errors,
                                phase=phase,
                                attempt=auto_fix_attempts,
                                guidance=guidance,
                                session=session,
                                on_update=on_update,
                            )
                            output_files.update(fixed)

                            # Re-zip with the patched files and overwrite the same Minio key.
                            buf = io.BytesIO()
                            with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
                                for p, c in plan_result.spec_files.items():
                                    zf.writestr(p, c)
                                for p, c in output_files.items():
                                    zf.writestr(p, c)
                            await asyncio.to_thread(minio_client.ensure_bucket)
                            await asyncio.to_thread(minio_client.upload, minio_key, buf.getvalue())
                            current_artifact_id = minio_key

                            await write_frame(
                                sse_event(
                                    "fix_complete",
                                    {
                                        "type": "fix_complete",
                                        "attempt": auto_fix_attempts,
                                        "artifactId": current_artifact_id,
                                        "fixedFiles": list(fixed.keys()),
                                    },
                                )
                            )
                            log.info(
                                "fix_complete emitted",
                                codegenId=codegen_id,
                                attempt=auto_fix_attempts,
                                fixedFiles=list(fixed.keys()),
                            )

                        except Exception as fix_err:
                            log.error("fix mode error", codegenId=codegen_id, attempt=auto_fix_attempts, err=str(fix_err))
                            await write_frame(
                                sse_event(
                                    "error",
                                    {"type": "error", "content": f"Fix attempt {auto_fix_attempts} failed: {fix_err}"},
                                )
                            )

            finally:
                codegen_fix_gates.pop(codegen_id, None)

            # ── 6. Final result ───────────────────────────────────────────────
            result_payload = {
                "type": "result",
                "status": "success",
                "fileCount": len(output_files),
                "files": list(output_files.keys()),
                "artifactId": current_artifact_id,
                "skipped": skipped,
                "errors": gen_errors,
            }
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
            # Clean up any leftover approval future.
            fut = codegen_approvals.pop(codegen_id, None)
            if fut and not fut.done():
                fut.set_result({"decision": "cancel", "feedback": None})
            # Clean up any leftover fix gate.
            codegen_fix_gates.pop(codegen_id, None)
            await queue.put(None)  # sentinel — closes the SSE generator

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


@router.post("/codegen/{codegen_id}/approve", status_code=204, dependencies=[Depends(require_api_key)])
async def codegen_approve(codegen_id: str = Path(...), body: ApproveBody = ...) -> None:
    fut = codegen_approvals.get(codegen_id)
    if fut is None or fut.done():
        raise HTTPException(status_code=404, detail="Codegen not found or already resolved")
    fut.set_result({"decision": body.decision, "feedback": body.feedback})


@router.post("/codegen/{codegen_id}/fix-signal", status_code=204, dependencies=[Depends(require_api_key)])
async def codegen_fix_signal(codegen_id: str = Path(...), body: FixSignalBody = ...) -> None:
    """Journey orchestrator drives the fix loop: send 'fix' with errors or 'proceed' when done."""
    gate = codegen_fix_gates.get(codegen_id)
    if gate is None:
        raise HTTPException(status_code=404, detail="Codegen is not in fix-loop mode or not found")
    await gate.put(body.model_dump())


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
