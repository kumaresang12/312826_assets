from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Migration Schemas
class MigrationBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: str = Field(..., max_length=1000)
    start_date: date
    target_date: date


class MigrationCreate(MigrationBase):
    status: Literal["planned", "in_progress", "testing", "completed"] = "planned"
    progress: int = Field(default=0, ge=0, le=100)
    components_count: int = Field(default=0, ge=0)
    components_migrated: int = Field(default=0, ge=0)


class MigrationUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    start_date: Optional[date] = None
    target_date: Optional[date] = None
    status: Optional[Literal["planned", "in_progress", "testing", "completed"]] = None
    progress: Optional[int] = Field(default=None, ge=0, le=100)
    components_count: Optional[int] = Field(default=None, ge=0)
    components_migrated: Optional[int] = Field(default=None, ge=0)


class MigrationResponse(MigrationBase):
    id: str
    status: Literal["planned", "in_progress", "testing", "completed"]
    progress: int
    components_count: int
    components_migrated: int
    created_at: datetime
    updated_at: datetime


# Test Execution Schemas
class TestExecutionBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    migration_id: str
    test_name: str = Field(..., max_length=200)
    test_type: Literal["unit", "integration", "e2e", "regression"]
    result: Literal["passed", "failed", "blocked", "skipped"]


class TestExecutionCreate(TestExecutionBase):
    duration_ms: Optional[int] = Field(default=None, ge=0)
    executed_at: Optional[datetime] = None
    error_message: Optional[str] = Field(default=None, max_length=2000)


class TestExecutionUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    test_name: Optional[str] = Field(default=None, max_length=200)
    test_type: Optional[Literal["unit", "integration", "e2e", "regression"]] = None
    result: Optional[Literal["passed", "failed", "blocked", "skipped"]] = None
    duration_ms: Optional[int] = Field(default=None, ge=0)
    executed_at: Optional[datetime] = None
    error_message: Optional[str] = Field(default=None, max_length=2000)


class TestExecutionResponse(TestExecutionBase):
    id: str
    duration_ms: Optional[int] = None
    executed_at: Optional[datetime] = None
    error_message: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Defect Schemas
class DefectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    migration_id: str
    title: str = Field(..., max_length=200)
    description: str = Field(..., max_length=2000)
    severity: Literal["critical", "high", "medium", "low"]


class DefectCreate(DefectBase):
    status: Literal["open", "in_progress", "resolved", "closed"] = "open"
    assignee: Optional[str] = Field(default=None, max_length=100)
    resolution_notes: Optional[str] = Field(default=None, max_length=2000)


class DefectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Optional[Literal["critical", "high", "medium", "low"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    resolution_notes: Optional[str] = Field(default=None, max_length=2000)


class DefectResponse(DefectBase):
    id: str
    defect_number: str
    status: Literal["open", "in_progress", "resolved", "closed"]
    assignee: Optional[str] = None
    resolution_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Pagination Response Schemas
class MigrationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MigrationResponse]
    total: int
    page: int
    page_size: int


class TestExecutionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestExecutionResponse]
    total: int
    page: int
    page_size: int


class DefectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DefectResponse]
    total: int
    page: int
    page_size: int


# Dashboard Stats
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_migrations: int
    migrations_in_progress: int
    migrations_completed: int
    total_tests: int
    tests_passed: int
    tests_failed: int
    total_defects: int
    open_defects: int
    critical_defects: int