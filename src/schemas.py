from datetime import datetime, date
from typing import Optional, List, Any
from pydantic import BaseModel, Field, ConfigDict
from typing import Literal


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Project Schemas
class ProjectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    source_language: Literal["python"] = "python"
    target_language: Literal["php"] = "php"
    repository_url: Optional[str] = Field(default=None, max_length=500)
    due_date: Optional[date] = None
    assigned_to: Optional[str] = Field(default=None, max_length=100)


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    repository_url: Optional[str] = Field(default=None, max_length=500)
    due_date: Optional[date] = None
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal["planning", "in_progress", "testing", "deployed", "completed"]] = None
    completion_percentage: Optional[int] = Field(default=None, ge=0, le=100)


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_number: str
    name: str
    description: Optional[str] = None
    source_language: str
    target_language: str
    repository_url: Optional[str] = None
    due_date: Optional[date] = None
    assigned_to: Optional[str] = None
    status: Literal["planning", "in_progress", "testing", "deployed", "completed"]
    completion_percentage: int
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    total: int
    page: int
    page_size: int


# Quality Check Schemas
class QualityCheckBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    check_type: Literal["code_review", "unit_test", "integration_test", "security_scan", "performance_test"]
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    findings: Optional[str] = Field(default=None, max_length=5000)


class QualityCheckCreate(QualityCheckBase):
    pass


class QualityCheckUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    result: Optional[Literal["passed", "failed", "pending", "in_progress"]] = None
    findings: Optional[str] = Field(default=None, max_length=5000)
    score: Optional[int] = Field(default=None, ge=0, le=100)


class QualityCheckResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_id: str
    project_name: Optional[str] = None
    check_type: Literal["code_review", "unit_test", "integration_test", "security_scan", "performance_test"]
    title: str
    description: Optional[str] = None
    result: Literal["passed", "failed", "pending", "in_progress"]
    findings: Optional[str] = None
    score: Optional[int] = None
    created_at: datetime
    updated_at: datetime


class QualityCheckListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[QualityCheckResponse]
    total: int
    page: int
    page_size: int


# Support Ticket Schemas
class SupportTicketBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=5000)
    priority: Literal["low", "medium", "high", "critical"]
    reported_by: Optional[str] = Field(default=None, max_length=100)


class SupportTicketCreate(SupportTicketBase):
    pass


class SupportTicketUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=5000)
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = None
    resolution_notes: Optional[str] = Field(default=None, max_length=5000)
    assigned_to: Optional[str] = Field(default=None, max_length=100)


class SupportTicketResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    ticket_number: str
    project_id: str
    project_name: Optional[str] = None
    title: str
    description: Optional[str] = None
    priority: Literal["low", "medium", "high", "critical"]
    status: Literal["open", "in_progress", "resolved", "closed"]
    reported_by: Optional[str] = None
    assigned_to: Optional[str] = None
    resolution_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class SupportTicketListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[SupportTicketResponse]
    total: int
    page: int
    page_size: int


# Dashboard Stats Schema
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_projects: int
    projects_in_progress: int
    projects_completed: int
    total_quality_checks: int
    checks_passed: int
    checks_failed: int
    open_tickets: int
    critical_tickets: int