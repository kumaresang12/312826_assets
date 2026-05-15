"""Load markdown skill files from ``construct_shared/skills/``."""

from __future__ import annotations

from pathlib import Path

from .task_paths import paths_for

_SKILLS_DIR = Path(__file__).parent / "skills"


def load_skill(relative_path: str) -> str:
    full = _SKILLS_DIR / relative_path
    return full.read_text(encoding="utf-8")


def substitute_paths(template: str, *, output_dir: str, target_prefix: str, plan_filename: str = "") -> str:
    target_dir = target_prefix.rstrip("/") or "."
    return (
        template
        .replace("{{OUTPUT_DIR}}", output_dir)
        .replace("{{TARGET_PREFIX}}", target_prefix)
        .replace("{{TARGET_DIR}}", target_dir)
        .replace("{{PLAN_FILENAME}}", plan_filename)
    )


def _substitute(template: str, mode: str) -> str:
    paths = paths_for(mode)
    return substitute_paths(
        template,
        output_dir=paths["output_dir"],
        target_prefix=paths["target_prefix"],
        plan_filename=paths["plan_filename"],
    )


def language_key(lang: str) -> str | None:
    l = (lang or "").lower()
    if "cobol" in l:
        return "cobol"
    if "java" in l:
        return "java"
    if "python" in l or "fastapi" in l or "flask" in l or "django" in l:
        return "python"
    return None


def load_language_skill(lang: str) -> str | None:
    key = language_key(lang)
    if not key:
        return None
    full = _SKILLS_DIR / "languages" / f"{key}.md"
    if not full.exists():
        return None
    return full.read_text(encoding="utf-8")


def build_plan_system_prompt(lang: str | None, mode: str) -> str:
    if mode == "greenfield":
        return _substitute(load_skill("greenfield-planning.md"), mode)
    if mode == "enhancement":
        return _substitute(load_skill("enhancement-planning.md"), mode)
    planning = load_skill("planning.md")
    if lang:
        planning = f"{planning}\n\n{load_skill(f'languages/{lang}.md')}"
    return _substitute(planning, mode)


def load_downstream_skill(name: str, mode: str) -> str:
    """Load coding.md / building.md / testing.md with mode-derived path substitution."""
    return _substitute(load_skill(name), mode)
