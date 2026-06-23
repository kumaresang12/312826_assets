from datetime import datetime, date
from typing import Optional, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Project Schemas
class ProjectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    source_repository: str = Field(..., max_length=500)
    target_repository: str = Field(..., max_length=500)
    target_date: Optional[date] = None
    status: Literal["planning", "in_progress", "testing", "completed", "on_hold"] = "planning"


class ProjectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    source_repository: str = Field(..., max_length=500)
    target_repository: str = Field(..., max_length=500)
    target_date: Optional[date] = None
    status: Literal["planning", "in_progress", "testing", "completed", "on_hold"] = "planning"


class ProjectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    source_repository: Optional[str] = Field(default=None, max_length=500)
    target_repository: Optional[str] = Field(default=None, max_length=500)
    target_date: Optional[date] = None
    status: Optional[Literal["planning", "in_progress", "testing", "completed", "on_hold"]] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    source_repository: str
    target_repository: str
    target_date: Optional[date] = None
    status: Literal["planning", "in_progress", "testing", "completed", "on_hold"]
    progress_percentage: int = 0
    total_tasks: int = 0
    completed_tasks: int = 0
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[ProjectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Migration Task Schemas
class MigrationTaskCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    source_file_path: str = Field(..., max_length=500)
    target_file_path: str = Field(..., max_length=500)
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    status: Literal["pending", "in_progress", "code_review", "testing", "completed", "blocked"] = "pending"
    assignee: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=5000)


class MigrationTaskUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    source_file_path: Optional[str] = Field(default=None, max_length=500)
    target_file_path: Optional[str] = Field(default=None, max_length=500)
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    status: Optional[Literal["pending", "in_progress", "code_review", "testing", "completed", "blocked"]] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=5000)


class MigrationTaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_id: str
    project_name: Optional[str] = None
    name: str
    description: Optional[str] = None
    source_file_path: str
    target_file_path: str
    priority: Literal["low", "medium", "high", "critical"]
    status: Literal["pending", "in_progress", "code_review", "testing", "completed", "blocked"]
    assignee: Optional[str] = None
    notes: Optional[str] = None
    test_run_count: int = 0
    last_test_result: Optional[Literal["passed", "failed", "error", "skipped"]] = None
    created_at: datetime
    updated_at: datetime


class MigrationTaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[MigrationTaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Test Run Schemas
class TestRunCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_id: str
    test_type: Literal["unit", "integration", "regression"]
    result: Literal["passed", "failed", "error", "skipped"]
    total_tests: int = Field(default=0, ge=0)
    passed_tests: int = Field(default=0, ge=0)
    failed_tests: int = Field(default=0, ge=0)
    duration_seconds: Optional[float] = Field(default=None, ge=0)
    output_log: Optional[str] = Field(default=None, max_length=50000)
    error_message: Optional[str] = Field(default=None, max_length=5000)


class TestRunResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    task_name: Optional[str] = None
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    test_type: Literal["unit", "integration", "regression"]
    result: Literal["passed", "failed", "error", "skipped"]
    total_tests: int = 0
    passed_tests: int = 0
    failed_tests: int = 0
    duration_seconds: Optional[float] = None
    output_log: Optional[str] = None
    error_message: Optional[str] = None
    executed_at: datetime
    created_at: datetime


class TestRunListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[TestRunResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Project Stats Schema
class ProjectStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    total_tasks: int = 0
    tasks_by_status: dict[str, int] = {}
    tasks_by_priority: dict[str, int] = {}
    total_test_runs: int = 0
    test_runs_by_type: dict[str, int] = {}
    test_runs_by_result: dict[str, int] = {}
    overall_pass_rate: float = 0.0