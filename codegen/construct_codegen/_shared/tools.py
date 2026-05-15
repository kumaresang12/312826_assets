"""Tool definitions + executor that RPCs into the active RemoteSession."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from .analyzers import analyze_file
from .logger import create_logger
from .session import RemoteSession

log = create_logger("tools")


TOOL_DEFINITIONS: list[dict[str, Any]] = [
    {
        "name": "read_file",
        "description": (
            "Read the full contents of a file at the given path relative to the workspace root. "
            "Use this to read source files before converting or analysing them."
        ),
        "input_schema": {
            "type": "object",
            "properties": {"path": {"type": "string", "description": "Relative path to the file from the workspace root."}},
            "required": ["path"],
        },
    },
    {
        "name": "list_directory",
        "description": (
            "List the files and subdirectories inside a directory. "
            "Use this to explore the workspace structure before deciding which files to include in a plan."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "path": {"type": "string", "description": "Relative path to the directory from the workspace root. Use '.' for the root."}
            },
            "required": ["path"],
        },
    },
    {
        "name": "write_file",
        "description": (
            "Write content to a file at the given path relative to the workspace root. "
            "Creates parent directories automatically if they do not exist. "
            "Use this to write migrated or generated files."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "path": {"type": "string", "description": "Relative path to the file from the workspace root."},
                "content": {"type": "string", "description": "The complete content to write to the file."},
            },
            "required": ["path", "content"],
        },
    },
    {
        "name": "run_command",
        "description": (
            "Run a shell command in the workspace root directory and return its output. "
            "Use this to install dependencies, run builds, execute tests, or check syntax."
        ),
        "input_schema": {
            "type": "object",
            "properties": {"command": {"type": "string", "description": "The shell command to execute."}},
            "required": ["command"],
        },
    },
    {
        "name": "analyze_file",
        "description": (
            "Parse a source file and extract its structure as JSON. "
            "For COBOL: returns paragraphs, data items with PIC types, PERFORM call graph, and COPY statements. "
            "For Python: returns imports, classes with base classes, and functions/methods with parameter types and return types. "
            "For Java: returns imports, class declarations, and method signatures. "
            "For JavaScript/TypeScript: returns imports, classes, functions, and exports. "
            "Use this instead of read_file when planning a migration — it gives you the exact names and types needed to write a precise plan."
        ),
        "input_schema": {
            "type": "object",
            "properties": {"path": {"type": "string", "description": "Relative path to the file from the workspace root."}},
            "required": ["path"],
        },
    },
    {
        "name": "search_files",
        "description": (
            "Search for files whose relative paths contain a given pattern. "
            "Use this to find all files of a specific type (e.g. '.py') or locate a module by name."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "pattern": {"type": "string", "description": "Case-insensitive substring to match against relative file paths."}
            },
            "required": ["pattern"],
        },
    },
]


def to_openai_tools(names: list[str] | None = None) -> list[dict[str, Any]]:
    """Convert TOOL_DEFINITIONS to OpenAI function-calling format used by LiteLLM."""
    defs = TOOL_DEFINITIONS if names is None else [d for d in TOOL_DEFINITIONS if d["name"] in names]
    return [
        {
            "type": "function",
            "function": {
                "name": d["name"],
                "description": d["description"],
                "parameters": d["input_schema"],
            },
        }
        for d in defs
    ]


@dataclass
class ToolCall:
    id: str
    name: str
    input: dict[str, Any]


@dataclass
class RemoteExecuteOptions:
    allow_run_command: bool = False
    flush_writes_immediately: bool = False
    run_command_timeout_ms: int | None = None


async def execute_tool_remote(
    call: ToolCall,
    session: RemoteSession,
    opts: RemoteExecuteOptions | None = None,
) -> str:
    opts = opts or RemoteExecuteOptions()
    name = call.name
    inp = call.input

    if name == "read_file":
        rel = str(inp.get("path", ""))
        if rel in session.read_cache:
            log.debug("read_file served from cache", path=rel)
            return session.read_cache[rel]
        if rel in session.writes:
            return session.writes[rel]
        try:
            result = await session.request_tool("read_file", {"path": rel})
            session.read_cache[rel] = result
            return result
        except Exception as err:
            return f'Error: could not read "{rel}". {err}'

    if name == "list_directory":
        rel = str(inp.get("path", "."))
        try:
            return await session.request_tool("list_directory", {"path": rel})
        except Exception as err:
            return f'Error: could not list "{rel}". {err}'

    if name == "search_files":
        pattern = str(inp.get("pattern", ""))
        try:
            return await session.request_tool("search_files", {"pattern": pattern})
        except Exception as err:
            return f"Error: search failed. {err}"

    if name == "analyze_file":
        rel = str(inp.get("path", ""))
        try:
            content = session.read_cache.get(rel) or session.writes.get(rel)
            if content is None:
                content = await session.request_tool("read_file", {"path": rel})
                session.read_cache[rel] = content
            return analyze_file(rel, content)
        except Exception as err:
            return f'Error: could not analyze "{rel}". {err}'

    if name == "write_file":
        rel = str(inp.get("path", ""))
        content = inp.get("content")
        if not isinstance(content, str):
            return 'Error: write_file requires a non-empty "content" parameter with the complete file content.'
        if opts.flush_writes_immediately:
            try:
                await session.request_tool("write_file", {"path": rel, "content": content})
                session.read_cache[rel] = content
                return f"Written: {rel}"
            except Exception as err:
                return f'Error: could not write "{rel}". {err}'
        session.writes[rel] = content
        session.read_cache.pop(rel, None)
        return f"Written: {rel}"

    if name == "run_command":
        if not (opts.allow_run_command or session.allow_run_command):
            return (
                "Error: run_command is disabled for this session. "
                "Set `allowRunCommand: true` in the request body to enable client-side shell execution."
            )
        command = str(inp.get("command", ""))
        try:
            return await session.request_tool("run_command", {"command": command}, opts.run_command_timeout_ms)
        except Exception as err:
            return f"Error: {err}"

    return f"Unknown tool: {name}"
