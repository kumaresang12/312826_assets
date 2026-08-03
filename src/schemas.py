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
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    wave: int = Field(..., ge=1, le=10)
    owner: Optional[str] = Field(default=None, max_length=100)
    repository_url: Optional[str] = Field(default=None, max_length=500)


class ApplicationCreate(ApplicationBase):
    pass


class ApplicationUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    wave: Optional[int] = Field(default=None, ge=1, le=10)
    owner: Optional[str] = Field(default=None, max_length=100)
    repository_url: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal['pending', 'in_progress', 'testing', 'completed', 'warranty']] = None


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    wave: int
    owner: Optional[str] = None
    repository_url: Optional[str] = None
    status: Literal['pending', 'in_progress', 'testing', 'completed', 'warranty']
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Defect Schemas
class DefectBase(BaseModel):
    title: str = Field(..., max_length=300)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Literal['critical', 'high', 'medium', 'low']


class DefectCreate(DefectBase):
    application_id: str
    reported_by: Optional[str] = Field(default=None, max_length=100)


class DefectUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=300)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Optional[Literal['critical', 'high', 'medium', 'low']] = None
    status: Optional[Literal['open', 'in_progress', 'resolved', 'closed']] = None
    resolution_notes: Optional[str] = Field(default=None, max_length=2000)
    assigned_to: Optional[str] = Field(default=None, max_length=100)


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_number: str
    application_id: str
    application_name: str
    title: str
    description: Optional[str] = None
    severity: Literal['critical', 'high', 'medium', 'low']
    status: Literal['open', 'in_progress', 'resolved', 'closed']
    reported_by: Optional[str] = None
    assigned_to: Optional[str] = None
    resolution_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DefectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DefectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# TestCase Schemas
class TestCaseBase(BaseModel):
    name: str = Field(..., max_length=300)
    description: Optional[str] = Field(default=None, max_length=2000)
    steps: Optional[str] = Field(default=None, max_length=5000)
    expected_result: Optional[str] = Field(default=None, max_length=2000)


class TestCaseCreate(TestCaseBase):
    application_id: str


class TestCaseUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=300)
    description: Optional[str] = Field(default=None, max_length=2000)
    steps: Optional[str] = Field(default=None, max_length=5000)
    expected_result: Optional[str] = Field(default=None, max_length=2000)
    result: Optional[Literal['pending', 'passed', 'failed', 'skipped']] = None
    executed_by: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class TestCaseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    application_name: str
    name: str
    description: Optional[str] = None
    steps: Optional[str] = None
    expected_result: Optional[str] = None
    result: Literal['pending', 'passed', 'failed', 'skipped']
    executed_by: Optional[str] = None
    executed_at: Optional[datetime] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class TestCaseListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestCaseResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class ApplicationsByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    in_progress: int = 0
    testing: int = 0
    completed: int = 0
    warranty: int = 0


class TestCasesByResult(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    passed: int = 0
    failed: int = 0
    skipped: int = 0


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_applications: int
    applications_by_status: ApplicationsByStatus
    total_defects: int
    open_defects: int
    critical_defects: int
    total_test_cases: int
    test_cases_by_result: TestCasesByResult