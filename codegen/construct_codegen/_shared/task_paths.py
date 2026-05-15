"""Mode-derived output paths.

Single source of truth for where each task mode writes its specs, plan,
and code. ``output_dir`` holds spec files and the human-readable plan;
``target_prefix`` is prepended to every generated code file's targetPath
(empty for enhancement, which edits files in place).
"""

from __future__ import annotations

from typing import TypedDict


class TaskPaths(TypedDict):
    output_dir: str
    target_prefix: str
    plan_filename: str


TASK_PATHS: dict[str, TaskPaths] = {
    "migration":   {"output_dir": "migrated",   "target_prefix": "migrated/",   "plan_filename": "MIGRATION_PLAN.md"},
    "greenfield":  {"output_dir": "generated",  "target_prefix": "generated/",  "plan_filename": "BUILD_PLAN.md"},
    "enhancement": {"output_dir": ".construct", "target_prefix": "",            "plan_filename": "ENHANCEMENT_PLAN.md"},
}


def paths_for(mode: str) -> TaskPaths:
    if mode not in TASK_PATHS:
        raise ValueError(f"Unknown task mode: {mode!r}")
    return TASK_PATHS[mode]
