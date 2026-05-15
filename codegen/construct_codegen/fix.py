"""Fix mode: LLM pass that repairs generated files after a build or test failure.

Called by the codegen route when the journey orchestrator sends a fix-signal.
The session (and its read_cache) remains open from the initial code-gen phase,
so the agent can read any file it already knows about without round-tripping
the extension again.
"""

from __future__ import annotations

import os
import time
from typing import Any, Awaitable, Callable

from ._shared.logger import create_logger
from ._shared.session import RemoteSession
from ._shared.skills_loader import (
    language_key,
    load_language_skill,
    load_skill,
    substitute_paths,
)
from ._shared.tools import ToolCall, to_openai_tools
from ._shared.llm_loop import extract_tool_calls, handle_tool_calls, one_round
from .types import MigrationPlan

log = create_logger("agent:codegen:fix")

FIX_MAX_TOOL_ROUNDS = 15
MODEL = os.environ.get("CODEGEN_MODEL", "claude-sonnet-4-6")
OnUpdate = Callable[[str, dict[str, Any]], Awaitable[None]]


async def run_fix_mode(
    *,
    plan: MigrationPlan,
    output_files: dict[str, str],
    spec_files: dict[str, str],
    errors: list[dict[str, Any]],
    phase: str,
    attempt: int,
    guidance: str | None,
    session: RemoteSession,
    on_update: OnUpdate,
) -> dict[str, str]:
    """Repair broken generated files.

    Returns a dict of {path: new_content} for every file that changed.
    The caller is responsible for merging these into output_files and
    re-zipping to Minio.
    """
    # Seed spec and generated files into read_cache so the LLM can access
    # them via read_file without needing the extension to serve them.
    for path, content in spec_files.items():
        session.read_cache[path] = content
    for path, content in output_files.items():
        session.read_cache[path] = content

    # Build system prompt — same language skills as the code agent so the
    # model has the same conventions in mind.
    coding_skill = substitute_paths(
        load_skill("coding.md"),
        output_dir=plan.outputDir,
        target_prefix=plan.targetPrefix,
    )
    skill_parts = [coding_skill]
    src_skill = load_language_skill(plan.sourceLanguage)
    if src_skill:
        skill_parts.append(src_skill)
    tgt_key = language_key(plan.targetLanguage)
    src_key = language_key(plan.sourceLanguage)
    if tgt_key and tgt_key != src_key:
        tgt_skill = load_language_skill(plan.targetLanguage)
        if tgt_skill:
            skill_parts.append(tgt_skill)
    system_prompt = "\n\n---\n\n".join(skill_parts)

    # Flatten the structured errors list into readable text for the prompt.
    error_lines: list[str] = []
    for e in errors:
        for key in ("output", "error", "content"):
            val = e.get(key)
            if isinstance(val, str) and val.strip():
                cmd = e.get("command", "")
                prefix = f"$ {cmd}\n" if cmd else ""
                error_lines.append(prefix + val.strip())
                break
    error_text = "\n\n".join(error_lines) if error_lines else "(no error output captured)"

    file_list = "\n".join(f"  {p}" for p in sorted(output_files.keys()))

    prompt_lines: list[str] = [
        f"The generated code failed during the {phase} phase. This is fix attempt #{attempt}.",
        "",
        "Files you can read with read_file:",
        file_list,
        "",
        f"## {phase.capitalize()} failure output",
        "```",
        error_text,
        "```",
    ]
    if guidance:
        prompt_lines += ["", "## Human guidance", guidance]
    prompt_lines += [
        "",
        "Read the relevant files, identify the root cause, and write fixes with write_file.",
        "Only write files that need to change. Do not run any commands.",
    ]

    messages: list[dict[str, Any]] = [{"role": "user", "content": "\n".join(prompt_lines)}]
    tools = to_openai_tools(["read_file", "list_directory", "write_file"])
    fixed: dict[str, str] = {}

    async def intercept_write(call: ToolCall) -> str:
        content = call.input.get("content")
        if not isinstance(content, str):
            return 'Error: write_file requires a non-empty "content" parameter.'
        path = str(call.input.get("path", ""))
        if not path:
            return 'Error: write_file requires a "path" parameter.'
        fixed[path] = content
        session.read_cache[path] = content  # keep cache coherent for subsequent reads
        log.info("fix: write captured", path=path, size=len(content.encode()))
        await on_update("status", {"content": f"Fixing {path}…"})
        return "File captured — fix will be applied."

    await on_update("thinking", {"content": f"Analysing {phase} errors (attempt {attempt})…"})
    log.info(
        "fix mode start",
        phase=phase,
        attempt=attempt,
        fileCount=len(output_files),
        errorCount=len(errors),
        hasGuidance=bool(guidance),
    )

    for rnd in range(FIX_MAX_TOOL_ROUNDS):
        started = time.time()
        result = await one_round(
            model=MODEL,
            system=system_prompt,
            messages=messages,
            tools=tools,
            max_tokens=16384,
        )
        message = result["message"]
        finish = result["finish_reason"]
        tool_calls = extract_tool_calls(message)
        log.debug(
            "fix: model response",
            rnd=rnd,
            ms=int((time.time() - started) * 1000),
            stop=finish,
            toolCalls=len(tool_calls),
        )
        messages.append(message)

        if tool_calls:
            results = await handle_tool_calls(tool_calls, session, write_interceptor=intercept_write)
            messages.extend(results)
            continue

        if finish == "length":
            messages.append({"role": "user", "content": "Continue."})
            continue

        # finish == "stop" — LLM is done
        break

    log.info("fix mode done", attempt=attempt, fixedFiles=list(fixed.keys()))
    return fixed
