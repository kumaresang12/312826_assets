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
    description: str = Field(..., max_length=1000)
    legacy_tech_stack: Optional[str] = Field(default=None, max_length=200)
    priority: Literal["low", "medium", "high", "critical"]
    target_date: date
    owner_name: Optional[str] = Field(default=None, max_length=100)


class ApplicationCreate(ApplicationBase):
    pass


class ApplicationUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    legacy_tech_stack: Optional[str] = Field(default=None, max_length=200)
    status: Optional[Literal["pending", "in_progress", "testing", "hypercare", "completed"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    target_date: Optional[date] = None
    owner_name: Optional[str] = Field(default=None, max_length=100)
    completion_percentage: Optional[int] = Field(default=None, ge=0, le=100)


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    legacy_tech_stack: Optional[str] = None
    status: Literal["pending", "in_progress", "testing", "hypercare", "completed"]
    priority: Literal["low", "medium", "high", "critical"]
    target_date: date
    owner_name: Optional[str] = None
    completion_percentage: int
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[ApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# TestCase Schemas
class TestCaseBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    test_type: Literal["unit", "integration", "e2e", "regression", "smoke"]
    preconditions: Optional[str] = Field(default=None, max_length=1000)
    test_steps: Optional[str] = Field(default=None, max_length=2000)
    expected_result: str = Field(..., max_length=1000)


class TestCaseCreate(TestCaseBase):
    application_id: str


class TestCaseUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    test_type: Optional[Literal["unit", "integration", "e2e", "regression", "smoke"]] = None
    status: Optional[Literal["pending", "passed", "failed", "blocked"]] = None
    preconditions: Optional[str] = Field(default=None, max_length=1000)
    test_steps: Optional[str] = Field(default=None, max_length=2000)
    expected_result: Optional[str] = Field(default=None, max_length=1000)
    actual_result: Optional[str] = Field(default=None, max_length=1000)
    executed_at: Optional[datetime] = None


class TestCaseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    application_name: str
    title: str
    description: Optional[str] = None
    test_type: Literal["unit", "integration", "e2e", "regression", "smoke"]
    status: Literal["pending", "passed", "failed", "blocked"]
    preconditions: Optional[str] = None
    test_steps: Optional[str] = None
    expected_result: str
    actual_result: Optional[str] = None
    executed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class TestCaseListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[TestCaseResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# SupportTicket Schemas
class SupportTicketBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: str = Field(..., max_length=3000)
    severity: Literal["low", "medium", "high", "critical"]
    reported_by: str = Field(..., max_length=100)


class SupportTicketCreate(SupportTicketBase):
    application_id: str


class SupportTicketUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=3000)
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = None
    severity: Optional[Literal["low", "medium", "high", "critical"]] = None
    resolution_notes: Optional[str] = Field(default=None, max_length=2000)
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    resolved_at: Optional[datetime] = None


class SupportTicketResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    ticket_number: str
    application_id: str
    application_name: str
    title: str
    description: str
    status: Literal["open", "in_progress", "resolved", "closed"]
    severity: Literal["low", "medium", "high", "critical"]
    reported_by: str
    assigned_to: Optional[str] = None
    resolution_notes: Optional[str] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class SupportTicketListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[SupportTicketResponse]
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
    hypercare: int = 0
    completed: int = 0


class TestCasesByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    passed: int = 0
    failed: int = 0
    blocked: int = 0


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_applications: int
    applications_by_status: ApplicationsByStatus
    total_test_cases: int
    test_cases_by_status: TestCasesByStatus
    total_support_tickets: int
    open_tickets: int
    critical_tickets: int