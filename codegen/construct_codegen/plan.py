"""Plan mode: scan repo, build a MigrationPlan via multi-round tool-use loop."""

from __future__ import annotations

import json
import os
import time
from dataclasses import dataclass
from typing import Any, Awaitable, Callable

from ._shared.logger import create_logger
from ._shared.session import RemoteSession
from ._shared.skills_loader import build_plan_system_prompt
from ._shared.task_paths import paths_for
from ._shared.tools import RemoteExecuteOptions, ToolCall, to_openai_tools

from ._shared.llm_loop import extract_tool_calls, handle_tool_calls, one_round, text_of

from .jsonx import extract_json
from .types import MigrationPlan, TaskMode

log = create_logger("agent:codegen:plan")


def _safe_json_parse(raw: str) -> Any:
    """Parse JSON tolerantly: try standard json.loads first, then ast.literal_eval
    as a fallback for LLM responses that use single-quoted keys/values."""
    import ast
    try:
        return json.loads(raw)
    except json.JSONDecodeError as first_err:
        try:
            result = ast.literal_eval(raw)
            if isinstance(result, dict):
                log.warn(
                    "plan: JSON had single quotes — parsed via ast.literal_eval",
                    preview=raw[:120],
                )
                # Round-trip through json to normalise to proper JSON types.
                return json.loads(json.dumps(result))
        except Exception:
            pass
        raise first_err

PLAN_MAX_TOOL_ROUNDS = 15
PLAN_FORCE_PLAN_ROUND = 12
PLAN_MAX_TOOLS_PER_ROUND = 5

MODEL = os.environ.get("CODEGEN_MODEL", "claude-sonnet-4-6")
OnUpdate = Callable[[str, dict[str, Any]], Awaitable[None]]


def detect_language(file_tree: str) -> tuple[str | None, str]:
    counts = {"java": 0, "py": 0, "cbl": 0, "ts": 0, "js": 0}
    for line in file_tree.split("\n"):
        idx = line.rfind(".")
        if idx < 0:
            continue
        ext = line[idx:].lower()
        if ext == ".java":
            counts["java"] += 1
        elif ext == ".py":
            counts["py"] += 1
        elif ext in {".cbl", ".cob", ".cobol"}:
            counts["cbl"] += 1
        elif ext in {".ts", ".tsx"}:
            counts["ts"] += 1
        elif ext in {".js", ".jsx", ".mjs"}:
            counts["js"] += 1
    if counts["cbl"]:
        return "cobol", f"COBOL ({counts['cbl']} files)"
    if counts["java"]:
        return "java", f"Java ({counts['java']} files)"
    if counts["py"]:
        return "python", f"Python ({counts['py']} files)"
    if counts["ts"] or counts["js"]:
        return None, f"JavaScript/TypeScript ({counts['ts'] + counts['js']} files)"
    return None, "Unknown"


@dataclass
class PlanResult:
    plan: MigrationPlan
    markdown: str
    spec_files: dict[str, str]
    messages: list[dict[str, Any]]


async def run_plan_mode(
    *,
    user_prompt: str,
    plan_mode: TaskMode,
    session: RemoteSession,
    on_update: OnUpdate,
    extra_context: str | None = None,
    prior_messages: list[dict[str, Any]] | None = None,
    feedback: str | None = None,
) -> PlanResult:
    """Run the plan agent. Two modes:

    1. First pass (``prior_messages`` is None): build the initial user message
       from ``user_prompt`` + repo file tree (or greenfield framing), then drive
       the LLM loop.
    2. Revision pass (``prior_messages`` is set): continue the prior
       conversation. The caller passes the messages returned by the previous
       :class:`PlanResult` and a ``feedback`` string captured from the user.
       We append the feedback as a fresh user turn and let the agent revise
       the plan and overwrite whichever spec files it needs to.

    ``PlanResult.messages`` is the full conversation transcript so the route
    layer can re-enter this function for another revision round.
    """
    log.info(
        "plan mode start",
        planMode=plan_mode,
        sessionId=session.id,
        extraContextChars=len(extra_context or ""),
        revision=prior_messages is not None,
    )
    lang: str | None = None

    if prior_messages is not None:
        # Revision pass — keep the prior conversation, append the user's feedback.
        if not feedback:
            raise ValueError("run_plan_mode: prior_messages requires a non-empty feedback string")
        await on_update("thinking", {"content": "Revising plan based on your feedback"})
        messages: list[dict[str, Any]] = list(prior_messages)
        messages.append(
            {
                "role": "user",
                "content": (
                    "The user has reviewed the plan above and asked for changes:\n\n"
                    f"{feedback}\n\n"
                    "Revise the plan and any spec files that need updating. Use write_file "
                    "to overwrite spec files that change (unchanged specs do not need to be "
                    "rewritten). Then output the revised final plan JSON in the same format "
                    "as before."
                ),
            }
        )
    elif plan_mode == "greenfield":
        await on_update("thinking", {"content": "Designing project architecture"})
        first_message_parts: list[str] = [
            "This is a greenfield project — no existing source code. Design and build the project from scratch.",
        ]
        if extra_context:
            first_message_parts += ["", "## Additional specification / supporting documents", extra_context]
        first_message_parts += ["", f"User request: {user_prompt}"]
        messages = [{"role": "user", "content": "\n".join(first_message_parts)}]
        log.info("greenfield: skipping file tree RPC", sessionId=session.id)
    else:
        await on_update("thinking", {"content": "Scanning repository structure"})
        try:
            file_tree = await session.request_tool("get_file_tree", {})
        except Exception as err:
            raise RuntimeError(f"Failed to fetch file tree from remote client: {err}") from err
        lang, label = detect_language(file_tree)
        n_files = sum(1 for line in file_tree.split("\n") if line.strip())
        log.info("file tree scanned", fileCount=n_files, lang=label)
        if plan_mode == "enhancement":
            thinking_msg = f"Detected {label} — planning changes"
        elif plan_mode == "greenfield":
            thinking_msg = f"Detected {label} — building generation plan"
        else:
            thinking_msg = f"Detected {label} — building migration plan"
        await on_update("thinking", {"content": thinking_msg})
        first_message_parts = [
            "Complete source file list (test directories and build output already excluded):",
            file_tree,
            "",
            f"Detected source language: {label}",
            "",
            (
                "IMPORTANT: The full file list above is everything available. Do NOT call "
                "search_files or list_directory — all paths are already visible. Only call "
                "analyze_file on key architectural files, then write the four spec files."
            ),
        ]
        if extra_context:
            first_message_parts += ["", "## Additional specification / supporting documents", extra_context]
        first_message_parts += ["", f"User request: {user_prompt}"]
        messages = [{"role": "user", "content": "\n".join(first_message_parts)}]

    # ``lang`` only matters on a first migration/enhancement pass — on a
    # revision pass we have no new file tree, so build the system prompt
    # without language hinting. (A revision keeps the same task mode so the
    # skill choice is consistent across rounds.)
    system_prompt = build_plan_system_prompt(lang, plan_mode)
    tools = to_openai_tools(["read_file", "analyze_file", "write_file"])

    async def intercept_spec_write(call: ToolCall) -> str:
        """Capture the spec into ``session.writes`` AND stream it back as a
        ``spec_file`` SSE event so the orchestrator (and extension) see each
        spec the moment it's written, rather than only at plan-complete."""
        content = call.input.get("content")
        if not isinstance(content, str):
            return (
                'Error: write_file requires a non-empty "content" parameter with the complete file content. '
                'Call write_file again with both "path" and "content" filled in.'
            )
        path = str(call.input.get("path", ""))
        if not path:
            return 'Error: write_file requires a "path" parameter.'
        session.writes[path] = content
        session.read_cache.pop(path, None)
        size = len(content.encode("utf-8"))
        log.info("plan: spec_file captured", path=path, bytes=size)
        return f"Written: {path}"

    final_text = ""

    for rnd in range(PLAN_MAX_TOOL_ROUNDS):
        started = time.time()
        log.debug("plan: model call", round=rnd, msgCount=len(messages))
        result = await one_round(
            model=MODEL,
            system=system_prompt,
            messages=messages,
            tools=tools,
            temperature=0,
            max_tokens=8192,
        )
        message = result["message"]
        finish = result["finish_reason"]
        tool_calls = extract_tool_calls(message)
        log.debug(
            "plan: model response",
            round=rnd,
            ms=int((time.time() - started) * 1000),
            stop=finish,
            toolUses=len(tool_calls),
            usage=result.get("usage"),
        )
        messages.append(message)

        if finish == "length" and tool_calls:
            await on_update("thinking", {"content": "Creating migration plan"})
            messages.extend(
                {"role": "tool", "tool_call_id": c.id, "content": "Truncated: response hit max_tokens. Please continue."}
                for c in tool_calls
            )
            messages.append({"role": "user", "content": "Continue."})
            continue

        if tool_calls:
            final_text = ""
            kept = tool_calls[:PLAN_MAX_TOOLS_PER_ROUND]
            dropped = tool_calls[PLAN_MAX_TOOLS_PER_ROUND:]

            for call in kept:
                rel = str(call.input.get("path", ""))
                fname = rel.rsplit("/", 1)[-1] or rel
                label = (
                    f"Analyzing {fname}" if call.name == "analyze_file"
                    else f"Reading {fname}" if call.name == "read_file"
                    else None  # write_file — spec writing is not surfaced until after approval
                )
                if label:
                    await on_update("thinking", {"content": label})

            tool_results = await handle_tool_calls(kept, session, write_interceptor=intercept_spec_write)
            for call in dropped:
                tool_results.append(
                    {"role": "tool", "tool_call_id": call.id, "content": "Skipped: too many tool calls in one round, max 5 allowed"}
                )
            messages.extend(tool_results)

            if rnd >= PLAN_FORCE_PLAN_ROUND:
                messages.append(
                    {
                        "role": "user",
                        "content": (
                            "IMPORTANT: You are running out of exploration rounds. Stop exploring now. "
                            "Write the spec files using write_file and immediately output the final migration plan JSON. "
                            "Do not call any more read or search tools."
                        ),
                    }
                )
            continue

        await on_update("thinking", {"content": "Generating migration plan"})
        final_text += text_of(message)
        log.debug("plan: text response received", round=rnd, finish=finish, chars=len(final_text))

        if finish == "stop":
            if not final_text:
                raise RuntimeError("Planning agent finished without returning a text response.")
            try:
                plan_json = extract_json(final_text)
            except ValueError:
                log.warn(
                    "plan: no JSON in response — requesting it explicitly",
                    round=rnd,
                    responsePreview=final_text[:300],
                )
                await on_update("thinking", {"content": "Requesting plan JSON"})
                messages.append({"role": "user", "content": (
                    "Your summary looks good, but you forgot to include the JSON plan block. "
                    "Please output ONLY the JSON plan now, inside a ```json ... ``` fenced block. "
                    "Do not repeat the summary."
                )})
                continue
            try:
                plan = MigrationPlan.model_validate(_safe_json_parse(plan_json))
            except Exception as parse_err:
                log.error("plan: JSON parse/validation failed", round=rnd, err=str(parse_err), rawJson=plan_json[:500])
                raise RuntimeError(f"Plan JSON failed validation: {parse_err}") from parse_err
            mode_paths = paths_for(plan_mode)
            plan.outputDir = mode_paths["output_dir"]
            plan.targetPrefix = mode_paths["target_prefix"]
            log.info(
                "plan ready",
                round=rnd,
                planFiles=len(plan.files),
                sourceLanguage=plan.sourceLanguage,
                targetLanguage=plan.targetLanguage,
                outputDir=plan.outputDir,
                specFiles=len(session.writes),
            )
            return PlanResult(
                plan=plan,
                markdown=final_text,
                spec_files=dict(session.writes),
                messages=messages,
            )

        if finish == "length":
            await on_update("thinking", {"content": "Creating migration plan"})
            messages.append({"role": "user", "content": "Continue."})
            continue

        if not final_text:
            raise RuntimeError("Planning agent finished without returning a text response.")
        try:
            plan_json = extract_json(final_text)
        except ValueError:
            log.warn(
                "plan: no JSON in response (non-stop finish) — requesting it explicitly",
                round=rnd,
                finish=finish,
                responsePreview=final_text[:300],
            )
            await on_update("thinking", {"content": "Requesting plan JSON"})
            messages.append({"role": "user", "content": (
                "Your summary looks good, but you forgot to include the JSON plan block. "
                "Please output ONLY the JSON plan now, inside a ```json ... ``` fenced block. "
                "Do not repeat the summary."
            )})
            continue
        try:
            plan = MigrationPlan.model_validate(_safe_json_parse(plan_json))
        except Exception as parse_err:
            log.error("plan: JSON parse/validation failed (non-stop finish)", round=rnd, err=str(parse_err), rawJson=plan_json[:500])
            raise RuntimeError(f"Plan JSON failed validation: {parse_err}") from parse_err
        mode_paths = paths_for(plan_mode)
        plan.outputDir = mode_paths["output_dir"]
        plan.targetPrefix = mode_paths["target_prefix"]
        return PlanResult(
            plan=plan,
            markdown=final_text,
            spec_files=dict(session.writes) if session is not None else dict(_spec_writes),
            messages=messages,
        )

    raise RuntimeError(f"Planning agent exceeded {PLAN_MAX_TOOL_ROUNDS} tool call rounds without producing a plan.")
