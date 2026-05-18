"""Builder agent: drives docker/build commands on the client via run_command RPC.

System prompt comes from skills/building.md. The agent has read_file,
list_directory, run_command. It loops until it stops calling tools
(success) or hits the round budget (failure). The agent does NOT have
write_file — codegen owns all file authorship; the builder only reads and
executes.

Returns (succeeded: bool, cmd_outputs: list[dict]) so the route can include
structured build-error information in the result SSE event, which the journey
orchestrator forwards to codegen's fix-signal endpoint."""

from __future__ import annotations

import asyncio
import os
import re
import time
from pathlib import Path as FsPath
from typing import Any, Awaitable, Callable

from construct_codegen.types import MigrationPlan
from ._shared.llm_loop import extract_tool_calls, handle_tool_calls, one_round
from ._shared.logger import create_logger
from ._shared.session import RemoteSession
from ._shared.skills_loader import load_skill, substitute_paths
from ._shared.tools import RemoteExecuteOptions, ToolCall, to_openai_tools

log = create_logger("agent:build")

MAX_ROUNDS = 25
RUN_COMMAND_TIMEOUT_MS = 10 * 60 * 1000
MODEL = os.environ.get("BUILDER_MODEL", "claude-sonnet-4-6")

# Deploy modes where the agent MUST execute docker-compose build (and start +
# verify for run-locally/deploy) before claiming success. "none" is the only
# mode where reading files and exiting is a legitimate "I'm done".
REQUIRES_BUILD = {"build-only", "run-locally", "deploy"}

# Per-mode minimum docker-compose stages that must appear in cmd_outputs
# before the agent can claim success. Exploration commands (find, ls, dir,
# read_file equivalents) do NOT satisfy these — only the named build/start
# stages count, as detected by detect_build_stage.
_REQUIRED_STAGES: dict[str, set[str]] = {
    "build-only": {"production-stage-build"},
    "run-locally": {"production-stage-build", "start-containers"},
    "deploy": {"production-stage-build", "start-containers"},
}


def _missing_required_stages(deploy_mode: str, cmd_outputs: list[dict[str, str]]) -> set[str]:
    """Return the set of required stages that did NOT run for this deploy mode."""
    required = _REQUIRED_STAGES.get(deploy_mode, set())
    if not required:
        return set()
    ran = {detect_build_stage(c.get("command", "")) for c in cmd_outputs}
    ran.discard(None)
    return required - ran

OnUpdate = Callable[[str, dict[str, Any]], Awaitable[None]]

_STAGE_PATTERNS: list[tuple[re.Pattern[str], str]] = [
    (re.compile(r"docker\s+compose.*--profile\s+test.*\bbuild\b", re.IGNORECASE), "test-stage-build"),
    (re.compile(r"docker\s+compose.*\bbuild\b", re.IGNORECASE), "production-stage-build"),
    (re.compile(r"docker\s+compose.*\bup\b", re.IGNORECASE), "start-containers"),
    (re.compile(r"docker\s+compose.*\bdown\b", re.IGNORECASE), "stop-containers"),
    (re.compile(r"docker\s+compose.*\bps\b", re.IGNORECASE), "verify-containers"),
    (re.compile(r"docker\s+compose.*\blogs\b", re.IGNORECASE), "fetch-logs"),
]


def detect_build_stage(cmd: str) -> str | None:
    for rx, name in _STAGE_PATTERNS:
        if rx.search(cmd):
            return name
    return None


async def _run_subprocess(
    cmd: str,
    *,
    cwd: str,
    on_update: OnUpdate,
    timeout_s: float,
    extra_env: dict[str, str] | None = None,
) -> str:
    # SECURITY: create_subprocess_shell is used because LLM-generated commands
    # may use shell features (pipes, &&, ||, redirects). Before moving to
    # production, review this and consider an allowlist of permitted commands
    # similar to what the extension currently has.
    env = {**os.environ, **(extra_env or {})}
    proc = await asyncio.create_subprocess_shell(
        cmd,
        cwd=cwd,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.STDOUT,
        env=env,
    )
    lines: list[str] = []
    try:
        async with asyncio.timeout(timeout_s):
            assert proc.stdout is not None
            async for raw in proc.stdout:
                line = raw.decode("utf-8", errors="replace").rstrip("\n")
                lines.append(line)
                await on_update("command_output", {"content": line})
            await proc.wait()
    except asyncio.TimeoutError:
        try:
            proc.kill()
        except ProcessLookupError:
            pass
        await proc.wait()
        lines.append(f"[Command timed out after {int(timeout_s)}s]")
    rc = proc.returncode if proc.returncode is not None else -1
    output = "\n".join(lines)
    return f"{output}\n[exit code: {rc}]" if rc != 0 else output


async def run_builder_agent(
    *,
    plan: MigrationPlan,
    session: RemoteSession,
    on_update: OnUpdate,
    artifact_dir: str | None = None,
    artifact_id: str | None = None,
) -> tuple[bool, list[dict[str, str]]]:
    """Run the builder agent.

    Returns (succeeded, cmd_outputs) where cmd_outputs is a list of
    {"command": str, "output": str} dicts for every run_command call made.
    On failure, the caller should pass the last few outputs to codegen's
    fix-signal so the fix agent has concrete error context.
    """
    server_side = artifact_dir is not None
    if server_side:
        await on_update("status", {"content": f"Running build server-side in {artifact_dir}"})
    else:
        await on_update("status", {"content": "⚠️ Make sure Docker Desktop is running before this step."})

    system_prompt = substitute_paths(
        load_skill("building.md"),
        output_dir=plan.outputDir,
        target_prefix=plan.targetPrefix,
    )

    msg_parts = [
        f"Target language: {plan.targetLanguage}{' + ' + plan.framework if plan.framework else ''}",
        f"Deploy mode: {plan.deployMode}",
        "",
    ]
    if server_side:
        msg_parts.append(f"The output files are in {artifact_dir}. Build and start the application from that directory.")
    else:
        msg_parts.append("The output files have been written to disk. Build and start the application now.")

    messages: list[dict[str, Any]] = [{"role": "user", "content": "\n".join(msg_parts)}]
    tools = to_openai_tools(["read_file", "list_directory", "run_command"])
    opts = RemoteExecuteOptions(
        allow_run_command=session.allow_run_command,
        flush_writes_immediately=True,
        run_command_timeout_ms=RUN_COMMAND_TIMEOUT_MS,
    )

    # ── Server-side tool interceptors (only active when artifact_dir is set) ──
    # All four tools are served locally so no call ever reaches the extension.
    # The extension's workspace is a different machine; only artifact_dir has
    # the generated files.

    def _clean(path: str) -> str:
        """Strip leading slashes to keep all paths inside artifact_dir."""
        stripped = path.lstrip("/").lstrip("\\")
        return stripped or path

    async def intercept_read_file(call: ToolCall) -> str:
        path = str(call.input.get("path", ""))
        # Cache is pre-seeded from the zip; writes also populate it.
        if path in session.read_cache:
            return session.read_cache[path]
        target = FsPath(artifact_dir) / _clean(path)  # type: ignore[arg-type]
        if not target.is_file():
            return f'Error: file not found: "{path}"'
        try:
            content = target.read_text(encoding="utf-8")
            session.read_cache[path] = content
            return content
        except (UnicodeDecodeError, OSError) as exc:
            return f'Error: could not read "{path}": {exc}'

    async def intercept_list_directory(call: ToolCall) -> str:
        path = str(call.input.get("path", "."))
        base = FsPath(artifact_dir)  # type: ignore[arg-type]
        if path not in (".", "", "/"):
            base = base / _clean(path)
        if not base.exists():
            return f'Error: directory not found: "{path}"'
        try:
            # Dirs first (with trailing slash), then files, both sorted.
            entries = sorted(base.iterdir(), key=lambda p: (not p.is_dir(), p.name))
            lines = [f"{e.name}/" if e.is_dir() else e.name for e in entries]
            return "\n".join(lines) if lines else "(empty directory)"
        except OSError as exc:
            return f'Error: could not list "{path}": {exc}'

    async def intercept_run_command(call: ToolCall) -> str:
        cmd = str(call.input.get("command", ""))
        # COMPOSE_PROJECT_NAME pins the Docker Compose project to the artifact
        # ID so builder and tester — running in separate containers with
        # different temp dirs — agree on the same image/container names.
        compose_env = {"COMPOSE_PROJECT_NAME": artifact_id} if artifact_id else {}
        return await _run_subprocess(
            cmd,
            cwd=artifact_dir,  # type: ignore[arg-type]
            on_update=on_update,
            timeout_s=RUN_COMMAND_TIMEOUT_MS / 1000,
            extra_env=compose_env,
        )

    local_tools = (
        {
            "read_file": intercept_read_file,
            "list_directory": intercept_list_directory,
            "run_command": intercept_run_command,
        }
        if server_side
        else None
    )

    log.info(
        "builder start",
        targetLanguage=plan.targetLanguage,
        framework=plan.framework,
        deployMode=plan.deployMode,
        sessionId=session.id,
        serverSide=server_side,
    )

    succeeded = False
    cmd_outputs: list[dict[str, str]] = []
    nudged = False

    try:
        for rnd in range(MAX_ROUNDS):
            started = time.time()
            result = await one_round(
                model=MODEL,
                system=system_prompt,
                messages=messages,
                tools=tools,
                max_tokens=4096,
            )
            message = result["message"]
            finish = result["finish_reason"]
            tool_calls = extract_tool_calls(message)
            log.debug(
                "build: model response",
                round=rnd,
                ms=int((time.time() - started) * 1000),
                stop=finish,
                usage=result.get("usage"),
            )
            messages.append(message)

            if not tool_calls:
                # Guard: for deploy modes that require Docker work, the agent
                # must have actually run the named build/start stages. Generic
                # exploration commands (find/ls/dir) do NOT count. Nudge once
                # with the specific missing stages; if it still won't comply,
                # hard-fail so the orchestrator can surface the failure.
                missing = _missing_required_stages(plan.deployMode, cmd_outputs)
                if missing and not nudged:
                    nudged = True
                    log.warn(
                        "builder: early-exit nudge",
                        round=rnd,
                        deployMode=plan.deployMode,
                        missingStages=sorted(missing),
                    )
                    stage_cmds = {
                        "production-stage-build": (
                            "docker compose -f <compose> build  AND  "
                            "docker compose -f <compose> --profile test build"
                        ),
                        "start-containers": "docker compose -f <compose> up -d",
                    }
                    missing_lines = "\n".join(
                        f"- {s}: {stage_cmds.get(s, s)}" for s in sorted(missing)
                    )
                    messages.append({
                        "role": "user",
                        "content": (
                            f"You exited without completing the required work for "
                            f"deployMode={plan.deployMode}. Exploration commands like "
                            f"`find`, `ls`, or `dir` do NOT count as the build. You "
                            f"still need to run:\n{missing_lines}\n\n"
                            f"Run those commands now against {{TARGET_PREFIX}}docker-compose.yml. "
                            f"Do not exit again until they have succeeded."
                        ),
                    })
                    continue
                if missing:
                    log.error(
                        "builder declared success without required stages",
                        round=rnd,
                        deployMode=plan.deployMode,
                        missingStages=sorted(missing),
                    )
                    return (False, [{
                        "command": "",
                        "output": (
                            f"Builder exited without executing the required docker "
                            f"compose stages for deployMode={plan.deployMode}. "
                            f"Missing: {sorted(missing)}. cmd_outputs={cmd_outputs}"
                        ),
                    }])
                succeeded = True
                log.info("builder complete", round=rnd, succeeded=True)
                return (True, [])

            for call in tool_calls:
                if call.name == "run_command":
                    cmd = str(call.input.get("command", ""))
                    stage = detect_build_stage(cmd)
                    log.info("build: run_command", round=rnd, cmd=cmd, stage=stage)
                    await on_update("thinking", {"content": f"$ {cmd}"})

            tool_results = await handle_tool_calls(
                tool_calls,
                session,
                opts=opts,
                local_tools=local_tools,
            )

            # Collect run_command outputs for error reporting.
            for call, tr in zip(tool_calls, tool_results):
                if call.name == "run_command":
                    cmd_outputs.append({
                        "command": str(call.input.get("command", "")),
                        "output": tr.get("content", "") if isinstance(tr, dict) else str(tr),
                    })

            messages.extend(tool_results)

        log.error("builder exceeded MAX_ROUNDS", rounds=MAX_ROUNDS)
        return (False, cmd_outputs[-5:])

    except asyncio.CancelledError:
        raise
    except Exception as err:
        log.error("builder unexpected error", err=str(err))
        return (False, [{"command": "", "output": str(err)}])
    finally:
        await on_update("build_output", {"content": "", "data": {"succeeded": succeeded}})


