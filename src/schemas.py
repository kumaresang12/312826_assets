from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Application Schemas
class ApplicationBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(None, max_length=1000)
    php_framework: Literal["laravel", "slim", "custom", "symfony"]
    python_framework: Literal["fastapi", "django", "flask"]
    lines_of_code: int = Field(..., ge=1)
    database_tables: int = Field(default=0, ge=0)
    external_apis: int = Field(default=0, ge=0)
    status: Literal["pending", "in_progress", "testing", "deployed", "decommissioned"] = "pending"
    progress_percent: int = Field(default=0, ge=0, le=100)


class ApplicationCreate(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(None, max_length=1000)
    php_framework: Literal["laravel", "slim", "custom", "symfony"]
    python_framework: Literal["fastapi", "django", "flask"]
    lines_of_code: int = Field(..., ge=1)
    database_tables: int = Field(default=0, ge=0)
    external_apis: int = Field(default=0, ge=0)
    status: Literal["pending", "in_progress", "testing", "deployed", "decommissioned"] = "pending"
    progress_percent: int = Field(default=0, ge=0, le=100)


class ApplicationUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=1000)
    php_framework: Optional[Literal["laravel", "slim", "custom", "symfony"]] = None
    python_framework: Optional[Literal["fastapi", "django", "flask"]] = None
    lines_of_code: Optional[int] = Field(None, ge=1)
    database_tables: Optional[int] = Field(None, ge=0)
    external_apis: Optional[int] = Field(None, ge=0)
    status: Optional[Literal["pending", "in_progress", "testing", "deployed", "decommissioned"]] = None
    progress_percent: Optional[int] = Field(None, ge=0, le=100)


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    php_framework: Literal["laravel", "slim", "custom", "symfony"]
    python_framework: Literal["fastapi", "django", "flask"]
    lines_of_code: int
    database_tables: int
    external_apis: int
    status: Literal["pending", "in_progress", "testing", "deployed", "decommissioned"]
    progress_percent: int
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ApplicationResponse]
    total: int
    page: int
    page_size: int


# Issue Schemas
class IssueBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=5000)
    application_id: str
    severity: Literal["critical", "high", "medium", "low"]
    status: Literal["open", "in_progress", "resolved", "closed"] = "open"
    assigned_to: Optional[str] = Field(None, max_length=100)
    resolution_notes: Optional[str] = Field(None, max_length=5000)


class IssueCreate(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=5000)
    application_id: str
    severity: Literal["critical", "high", "medium", "low"]
    status: Literal["open", "in_progress", "resolved", "closed"] = "open"
    assigned_to: Optional[str] = Field(None, max_length=100)
    resolution_notes: Optional[str] = Field(None, max_length=5000)


class IssueUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=5000)
    severity: Optional[Literal["critical", "high", "medium", "low"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = None
    assigned_to: Optional[str] = Field(None, max_length=100)
    resolution_notes: Optional[str] = Field(None, max_length=5000)


class IssueResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    issue_number: str
    title: str
    description: Optional[str] = None
    application_id: str
    application_name: str
    severity: Literal["critical", "high", "medium", "low"]
    status: Literal["open", "in_progress", "resolved", "closed"]
    assigned_to: Optional[str] = None
    resolution_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class IssueListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[IssueResponse]
    total: int
    page: int
    page_size: int


# TestRun Schemas
class TestRunBase(BaseModel):
    application_id: str
    test_type: Literal["unit", "integration", "load", "security", "e2e"]
    status: Literal["pending", "running", "passed", "failed"] = "pending"
    tests_total: int = Field(default=0, ge=0)
    tests_passed: int = Field(default=0, ge=0)
    tests_failed: int = Field(default=0, ge=0)
    coverage_percent: Optional[float] = Field(None, ge=0, le=100)
    execution_time_seconds: Optional[int] = Field(None, ge=0)
    notes: Optional[str] = Field(None, max_length=2000)


class TestRunCreate(BaseModel):
    application_id: str
    test_type: Literal["unit", "integration", "load", "security", "e2e"]
    status: Literal["pending", "running", "passed", "failed"] = "pending"
    tests_total: int = Field(default=0, ge=0)
    tests_passed: int = Field(default=0, ge=0)
    tests_failed: int = Field(default=0, ge=0)
    coverage_percent: Optional[float] = Field(None, ge=0, le=100)
    execution_time_seconds: Optional[int] = Field(None, ge=0)
    notes: Optional[str] = Field(None, max_length=2000)


class TestRunUpdate(BaseModel):
    status: Optional[Literal["pending", "running", "passed", "failed"]] = None
    tests_total: Optional[int] = Field(None, ge=0)
    tests_passed: Optional[int] = Field(None, ge=0)
    tests_failed: Optional[int] = Field(None, ge=0)
    coverage_percent: Optional[float] = Field(None, ge=0, le=100)
    execution_time_seconds: Optional[int] = Field(None, ge=0)
    notes: Optional[str] = Field(None, max_length=2000)


class TestRunResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    application_name: str
    test_type: Literal["unit", "integration", "load", "security", "e2e"]
    status: Literal["pending", "running", "passed", "failed"]
    tests_total: int
    tests_passed: int
    tests_failed: int
    coverage_percent: Optional[float] = None
    execution_time_seconds: Optional[int] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class TestRunListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestRunResponse]
    total: int
    page: int
    page_size: int


# Dashboard Schemas
class ApplicationsByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    in_progress: int = 0
    testing: int = 0
    deployed: int = 0
    decommissioned: int = 0


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_applications: int
    applications_by_status: ApplicationsByStatus
    total_lines_of_code: int
    migrated_lines_of_code: int
    total_issues: int
    open_issues: int
    critical_issues: int
    average_coverage_percent: Optional[float] = None
    latest_test_runs: List[TestRunResponse]