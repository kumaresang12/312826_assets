from datetime import datetime, date
from typing import Optional, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Migration Schemas
class MigrationBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    application_name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    migration_type: Literal["automated", "manual"]
    source_framework: str = Field(..., max_length=100)
    target_framework: str = Field(..., max_length=100)
    target_completion_date: Optional[date] = None
    estimated_cost_savings: Optional[float] = Field(default=None, ge=0)


class MigrationCreate(MigrationBase):
    pass


class MigrationUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    application_name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["pending", "in_progress", "testing", "deployed", "rolled_back"]] = None
    target_completion_date: Optional[date] = None
    estimated_cost_savings: Optional[float] = Field(default=None, ge=0)
    actual_cost_savings: Optional[float] = Field(default=None, ge=0)
    code_coverage_percentage: Optional[float] = Field(default=None, ge=0, le=100)
    performance_variance_percentage: Optional[float] = None
    uptime_percentage: Optional[float] = Field(default=None, ge=0, le=100)


class MigrationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_name: str
    description: Optional[str] = None
    migration_type: Literal["automated", "manual"]
    status: Literal["pending", "in_progress", "testing", "deployed", "rolled_back"]
    source_framework: str
    target_framework: str
    target_completion_date: Optional[date] = None
    estimated_cost_savings: Optional[float] = None
    actual_cost_savings: Optional[float] = None
    code_coverage_percentage: Optional[float] = None
    performance_variance_percentage: Optional[float] = None
    uptime_percentage: Optional[float] = None
    created_at: datetime
    updated_at: datetime


# TestResult Schemas
class TestResultBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    migration_id: str
    test_type: Literal["unit", "integration", "performance", "security", "data_validation"]
    status: Literal["passed", "failed", "running", "pending"]
    tests_passed: Optional[int] = Field(default=0, ge=0)
    tests_failed: Optional[int] = Field(default=0, ge=0)
    tests_total: Optional[int] = Field(default=0, ge=0)
    coverage_percentage: Optional[float] = Field(default=None, ge=0, le=100)
    execution_time_seconds: Optional[float] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=2000)


class TestResultCreate(TestResultBase):
    pass


class TestResultUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal["passed", "failed", "running", "pending"]] = None
    tests_passed: Optional[int] = Field(default=None, ge=0)
    tests_failed: Optional[int] = Field(default=None, ge=0)
    tests_total: Optional[int] = Field(default=None, ge=0)
    coverage_percentage: Optional[float] = Field(default=None, ge=0, le=100)
    execution_time_seconds: Optional[float] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=2000)


class TestResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    migration_id: str
    test_type: Literal["unit", "integration", "performance", "security", "data_validation"]
    status: Literal["passed", "failed", "running", "pending"]
    tests_passed: Optional[int] = None
    tests_failed: Optional[int] = None
    tests_total: Optional[int] = None
    coverage_percentage: Optional[float] = None
    execution_time_seconds: Optional[float] = None
    notes: Optional[str] = None
    executed_at: datetime
    created_at: datetime
    updated_at: datetime


# Incident Schemas
class IncidentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    migration_id: str
    title: str = Field(..., max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    severity: Literal["critical", "high", "medium", "low"]
    affected_component: Optional[str] = Field(default=None, max_length=200)


class IncidentCreate(IncidentBase):
    pass


class IncidentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    severity: Optional[Literal["critical", "high", "medium", "low"]] = None
    status: Optional[Literal["open", "investigating", "resolved", "closed"]] = None
    affected_component: Optional[str] = Field(default=None, max_length=200)
    resolution_notes: Optional[str] = Field(default=None, max_length=5000)
    resolved_at: Optional[datetime] = None


class IncidentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    incident_number: str
    migration_id: str
    title: str
    description: Optional[str] = None
    severity: Literal["critical", "high", "medium", "low"]
    status: Literal["open", "investigating", "resolved", "closed"]
    affected_component: Optional[str] = None
    resolution_notes: Optional[str] = None
    reported_at: datetime
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Pagination Schemas
class PaginatedMigrations(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[MigrationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedTestResults(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[TestResultResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedIncidents(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[IncidentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Stats Schemas
class MigrationStatsByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    in_progress: int = 0
    testing: int = 0
    deployed: int = 0
    rolled_back: int = 0


class MigrationStatsByType(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    automated: int = 0
    manual: int = 0


class MigrationStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_migrations: int
    by_status: MigrationStatsByStatus
    by_type: MigrationStatsByType
    avg_code_coverage: Optional[float] = None
    total_cost_savings: Optional[float] = None