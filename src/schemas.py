from datetime import datetime, date
from typing import Optional, Literal, Any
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
    description: str = Field(..., max_length=500)
    wave: int = Field(..., ge=1, le=4)
    status: Literal["not_started", "in_progress", "testing", "deployed", "completed"] = "not_started"
    progress: int = Field(default=0, ge=0, le=100)
    owner: Optional[str] = Field(default=None, max_length=100)
    target_date: Optional[date] = None


class ApplicationCreate(BaseModel):
    name: str = Field(..., max_length=100)
    description: str = Field(..., max_length=500)
    wave: int = Field(..., ge=1, le=4)
    status: Literal["not_started", "in_progress", "testing", "deployed", "completed"] = "not_started"
    progress: int = Field(default=0, ge=0, le=100)
    owner: Optional[str] = Field(default=None, max_length=100)
    target_date: Optional[date] = None


class ApplicationUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    wave: Optional[int] = Field(default=None, ge=1, le=4)
    status: Optional[Literal["not_started", "in_progress", "testing", "deployed", "completed"]] = None
    progress: Optional[int] = Field(default=None, ge=0, le=100)
    owner: Optional[str] = Field(default=None, max_length=100)
    target_date: Optional[date] = None


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    wave: int
    status: Literal["not_started", "in_progress", "testing", "deployed", "completed"]
    progress: int
    owner: Optional[str] = None
    target_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[ApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Defect Schemas
class DefectBase(BaseModel):
    application_id: str
    title: str = Field(..., max_length=200)
    description: str = Field(..., max_length=2000)
    priority: Literal["p0", "p1", "p2", "p3"]
    status: Literal["open", "in_progress", "resolved", "closed"] = "open"
    assignee: Optional[str] = Field(default=None, max_length=100)
    resolution_notes: Optional[str] = Field(default=None, max_length=1000)


class DefectCreate(BaseModel):
    application_id: str
    title: str = Field(..., max_length=200)
    description: str = Field(..., max_length=2000)
    priority: Literal["p0", "p1", "p2", "p3"]
    status: Literal["open", "in_progress", "resolved", "closed"] = "open"
    assignee: Optional[str] = Field(default=None, max_length=100)
    resolution_notes: Optional[str] = Field(default=None, max_length=1000)


class DefectUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    priority: Optional[Literal["p0", "p1", "p2", "p3"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    resolution_notes: Optional[str] = Field(default=None, max_length=1000)


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_number: str
    application_id: str
    application_name: Optional[str] = None
    title: str
    description: str
    priority: Literal["p0", "p1", "p2", "p3"]
    status: Literal["open", "in_progress", "resolved", "closed"]
    assignee: Optional[str] = None
    resolution_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DefectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[DefectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# TestRun Schemas
class TestRunBase(BaseModel):
    application_id: str
    test_type: Literal["unit", "integration", "e2e", "accessibility", "performance", "security"]
    run_date: Optional[datetime] = None
    total_tests: int = Field(default=0, ge=0)
    passed_tests: int = Field(default=0, ge=0)
    failed_tests: int = Field(default=0, ge=0)
    coverage_percentage: Optional[float] = Field(default=None, ge=0, le=100)
    result: Literal["passed", "failed", "running"] = "running"
    notes: Optional[str] = Field(default=None, max_length=1000)


class TestRunCreate(BaseModel):
    application_id: str
    test_type: Literal["unit", "integration", "e2e", "accessibility", "performance", "security"]
    run_date: Optional[datetime] = None
    total_tests: int = Field(default=0, ge=0)
    passed_tests: int = Field(default=0, ge=0)
    failed_tests: int = Field(default=0, ge=0)
    coverage_percentage: Optional[float] = Field(default=None, ge=0, le=100)
    result: Literal["passed", "failed", "running"] = "running"
    notes: Optional[str] = Field(default=None, max_length=1000)


class TestRunUpdate(BaseModel):
    total_tests: Optional[int] = Field(default=None, ge=0)
    passed_tests: Optional[int] = Field(default=None, ge=0)
    failed_tests: Optional[int] = Field(default=None, ge=0)
    coverage_percentage: Optional[float] = Field(default=None, ge=0, le=100)
    result: Optional[Literal["passed", "failed", "running"]] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class TestRunResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    application_name: Optional[str] = None
    test_type: Literal["unit", "integration", "e2e", "accessibility", "performance", "security"]
    run_date: datetime
    total_tests: int
    passed_tests: int
    failed_tests: int
    coverage_percentage: Optional[float] = None
    result: Literal["passed", "failed", "running"]
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class TestRunListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[TestRunResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class ApplicationsByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    not_started: int = 0
    in_progress: int = 0
    testing: int = 0
    deployed: int = 0
    completed: int = 0


class ApplicationsByWave(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    wave_1: int = 0
    wave_2: int = 0
    wave_3: int = 0
    wave_4: int = 0


class DefectsByPriority(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    p0: int = 0
    p1: int = 0
    p2: int = 0
    p3: int = 0


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_applications: int
    applications_by_status: ApplicationsByStatus
    applications_by_wave: ApplicationsByWave
    open_defects: int
    defects_by_priority: DefectsByPriority
    average_test_coverage: float
    overall_progress: int