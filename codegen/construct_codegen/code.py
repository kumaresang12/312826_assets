"""Code mode: generate one target file from the plan via a fresh tool-use loop.

Each call to ``run_code_mode`` produces ``GeneratedFile``s for a single
``MigrationFile``. write_file is intercepted — content is captured into the
return value rather than RPC'd to the client. The /codegen handler streams a
``file_generated`` event for each output.
"""

from __future__ import annotations

import os
import time
from typing import Any, Awaitable, Callable

from ._shared.logger import create_logger
from ._shared.session import RemoteSession
from ._shared.skills_loader import load_language_skill, load_skill, language_key, substitute_paths
from ._shared.tools import ToolCall, to_openai_tools

from ._shared.llm_loop import extract_tool_calls, handle_tool_calls, one_round, text_of
from .types import GeneratedFile, MigrationFile, MigrationPlan

log = create_logger("agent:codegen:code")

CODE_MAX_TOOL_ROUNDS = 10
MODEL = os.environ.get("CODEGEN_MODEL", "claude-sonnet-4-6")
OnUpdate = Callable[[str, dict[str, Any]], Awaitable[None]]


def build_code_system_prompt(plan: MigrationPlan) -> str:
    coding = substitute_paths(
        load_skill("coding.md"),
        output_dir=plan.outputDir,
        target_prefix=plan.targetPrefix,
    )
    parts = [coding, load_skill("database.md")]
    src_skill = load_language_skill(plan.sourceLanguage)
    if src_skill:
        parts.append(src_skill)
    tgt_key = language_key(plan.targetLanguage)
    src_key = language_key(plan.sourceLanguage)
    if tgt_key and tgt_key != src_key:
        tgt_skill = load_language_skill(plan.targetLanguage)
        if tgt_skill:
            parts.append(tgt_skill)
    return "\n\n---\n\n".join(parts)


async def run_code_mode(
    *,
    plan: MigrationPlan,
    file: MigrationFile,
    session: RemoteSession,
    on_update: OnUpdate,
    spec_files: dict[str, str] | None = None,
    prior_errors: str | None = None,
) -> list[GeneratedFile]:
    system_prompt = build_code_system_prompt(plan)

    # Seed spec files into session read cache so the code agent can read them
    # via the normal read_file tool (works for all modes including greenfield).
    if spec_files:
        for k, v in spec_files.items():
            session.read_cache.setdefault(k, v)

    code_spec = (spec_files or {}).get(f"{plan.outputDir}/specs/code-agent-spec.md", "")

    if plan.sourceLanguage == "greenfield":
        task_line = (
            f"Build a new {plan.targetLanguage}"
            f"{' + ' + plan.framework if plan.framework else ''} project."
        )
    elif plan.sourceLanguage == plan.targetLanguage:
        task_line = (
            f"Modify the existing {plan.targetLanguage}"
            f"{' + ' + plan.framework if plan.framework else ''} codebase."
        )
    else:
        task_line = (
            f"Convert from {plan.sourceLanguage} to {plan.targetLanguage}"
            f"{' + ' + plan.framework if plan.framework else ''}."
        )

    lines = [
        task_line,
        "",
        f"Source file: {file.sourcePath}",
        f"Target path: {file.targetPath}",
        f"Description: {file.description}",
        "",
    ]
    if code_spec:
        lines += ["## Code Generation Spec (from planning agent — follow this exactly)", code_spec, ""]
    if file.sourcePath:
        lines += [
            f'Start by calling read_file("{file.sourcePath}") to read the source code.',
            f'Then read any related files you need, then call write_file("{file.targetPath}", <generated code>).',
        ]
    else:
        lines += [
            "This is a new file with no source — generate the content from scratch.",
            f'Call write_file("{file.targetPath}", <generated content>) directly without reading any file first.',
        ]
    if prior_errors:
        lines += ["", "## Fix the following errors from the previous attempt:", prior_errors]

    messages: list[dict[str, Any]] = [{"role": "user", "content": "\n".join(lines)}]
    tools = to_openai_tools(["read_file", "search_files", "write_file"])

    log.info(
        "code mode start",
        target=file.targetPath,
        source=file.sourcePath,
        hasCodeSpec=bool(code_spec),
        action=file.action or "convert",
    )

    captured: list[GeneratedFile] = []

    async def intercept_write(call: ToolCall) -> str:
        content = call.input.get("content")
        if not isinstance(content, str):
            return (
                'Error: write_file requires a non-empty "content" parameter with the complete file content. '
                'Call write_file again with both "path" and "content" filled in.'
            )
        path = str(call.input.get("path", file.targetPath))
        existing = next((i for i, c in enumerate(captured) if c.targetPath == path), -1)
        gf = GeneratedFile(targetPath=path, code=content)
        if existing >= 0:
            captured[existing] = gf
        else:
            captured.append(gf)
        log.info("code: write_file captured", path=path, bytes=len(content.encode("utf-8")))
        await on_update("status", {"content": "Generating converted code..."})
        return "File captured successfully."

    for rnd in range(CODE_MAX_TOOL_ROUNDS):
        if rnd == 0:
            await on_update("status", {"content": "Analyzing dependencies..."})
        if rnd == 2 and not captured:
            await on_update("status", {"content": "Still working..."})

        started = time.time()
        log.debug("code: model call", target=file.targetPath, round=rnd, msgCount=len(messages))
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
            "code: model response",
            target=file.targetPath,
            round=rnd,
            ms=int((time.time() - started) * 1000),
            stop=finish,
            usage=result.get("usage"),
        )
        messages.append(message)

        if tool_calls:
            results = await handle_tool_calls(tool_calls, session, write_interceptor=intercept_write)
            messages.extend(results)
            if captured:
                return captured
            continue

        if finish == "stop":
            if captured:
                return captured
            raise RuntimeError(f"Coding agent finished without calling write_file for: {file.targetPath}")
        if finish == "length":
            messages.append({"role": "user", "content": "Continue."})
            continue

    if captured:
        return captured
    raise RuntimeError(f"Coding agent exceeded {CODE_MAX_TOOL_ROUNDS} tool call rounds for: {file.targetPath}")
