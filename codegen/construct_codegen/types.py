"""Plan/file shapes returned by the planner and consumed by the coder."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class MigrationFile(BaseModel):
    targetPath: str
    description: str = ""
    sourcePath: str | None = None
    action: Literal["convert", "copy"] | None = None


class MigrationPlan(BaseModel):
    sourceLanguage: str
    targetLanguage: str
    framework: str | None = None
    files: list[MigrationFile] = Field(default_factory=list)
    steps: list[str] = Field(default_factory=list)
    deployMode: Literal["docker", "local", "none", "run-locally", "build-only", "deploy"] = "none"
    buildCommand: str | None = None
    runCommand: str | None = None
    outputDir: str = ""
    targetPrefix: str = ""


class GeneratedFile(BaseModel):
    targetPath: str
    code: str


TaskMode = Literal["migration", "greenfield", "enhancement"]
