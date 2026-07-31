from datetime import datetime
from typing import Optional, Literal
from pydantic import BaseModel, ConfigDict, Field


# Application Schemas
class ApplicationBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    wave: Literal["wave_1", "wave_2", "wave_3"]
    owner: Optional[str] = Field(default=None, max_length=100)
    repository_url: Optional[str] = Field(default=None, max_length=255)


class ApplicationCreate(ApplicationBase):
    pass


class ApplicationUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    wave: Optional[Literal["wave_1", "wave_2", "wave_3"]] = None
    status: Optional[Literal["pending", "in_progress", "testing", "hypercare", "warranty", "completed"]] = None
    owner: Optional[str] = Field(default=None, max_length=100)
    repository_url: Optional[str] = Field(default=None, max_length=255)
    progress_percent: Optional[int] = Field(default=None, ge=0, le=100)


class ApplicationResponse(ApplicationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["pending", "in_progress", "testing", "hypercare", "warranty", "completed"]
    progress_percent: int
    defect_count: int
    test_case_count: int
    created_at: datetime
    updated_at: datetime


# Defect Schemas
class DefectBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Literal["critical", "high", "medium", "low"]
    reported_by: Optional[str] = Field(default=None, max_length=100)
    steps_to_reproduce: Optional[str] = Field(default=None, max_length=2000)


class DefectCreate(DefectBase):
    application_id: str


class DefectUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Optional[Literal["critical", "high", "medium", "low"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = None
    reported_by: Optional[str] = Field(default=None, max_length=100)
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    steps_to_reproduce: Optional[str] = Field(default=None, max_length=2000)
    resolution_notes: Optional[str] = Field(default=None, max_length=2000)


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_number: str
    title: str
    description: Optional[str] = None
    application_id: str
    application_name: str
    severity: Literal["critical", "high", "medium", "low"]
    status: Literal["open", "in_progress", "resolved", "closed"]
    reported_by: Optional[str] = None
    assigned_to: Optional[str] = None
    steps_to_reproduce: Optional[str] = None
    resolution_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Test Case Schemas
class TestCaseBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    test_type: Literal["unit", "integration", "e2e", "regression", "performance"]
    preconditions: Optional[str] = Field(default=None, max_length=1000)
    test_steps: Optional[str] = Field(default=None, max_length=2000)
    expected_result: Optional[str] = Field(default=None, max_length=1000)


class TestCaseCreate(TestCaseBase):
    application_id: str


class TestCaseUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    test_type: Optional[Literal["unit", "integration", "e2e", "regression", "performance"]] = None
    result: Optional[Literal["pending", "passed", "failed", "skipped"]] = None
    preconditions: Optional[str] = Field(default=None, max_length=1000)
    test_steps: Optional[str] = Field(default=None, max_length=2000)
    expected_result: Optional[str] = Field(default=None, max_length=1000)
    actual_result: Optional[str] = Field(default=None, max_length=1000)
    executed_by: Optional[str] = Field(default=None, max_length=100)
    executed_at: Optional[datetime] = None


class TestCaseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    application_id: str
    application_name: str
    test_type: Literal["unit", "integration", "e2e", "regression", "performance"]
    result: Literal["pending", "passed", "failed", "skipped"]
    preconditions: Optional[str] = None
    test_steps: Optional[str] = None
    expected_result: Optional[str] = None
    actual_result: Optional[str] = None
    executed_by: Optional[str] = None
    executed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Paginated Response Schemas
class ApplicationListResponse(BaseModel):
    items: list[ApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class DefectListResponse(BaseModel):
    items: list[DefectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class TestCaseListResponse(BaseModel):
    items: list[TestCaseResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class ApplicationsByStatus(BaseModel):
    pending: int = 0
    in_progress: int = 0
    testing: int = 0
    hypercare: int = 0
    warranty: int = 0
    completed: int = 0


class ApplicationsByWave(BaseModel):
    wave_1: int = 0
    wave_2: int = 0
    wave_3: int = 0


class DashboardSummary(BaseModel):
    total_applications: int
    applications_by_status: ApplicationsByStatus
    applications_by_wave: ApplicationsByWave
    total_defects: int
    open_defects: int
    critical_defects: int
    total_test_cases: int
    passed_test_cases: int
    failed_test_cases: int


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None