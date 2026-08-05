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


# Employee Schemas
class EmployeeCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    department: Literal["engineering", "sales", "operations", "hr", "finance", "marketing"]
    job_title: str = Field(max_length=150)
    job_level: Literal["ic", "manager", "director", "executive"] = "ic"
    start_date: date
    manager_name: str = Field(max_length=200)
    manager_email: Optional[str] = Field(default=None, max_length=255)
    work_location: Literal["remote", "office", "hybrid"] = "hybrid"


class EmployeeUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    department: Optional[Literal["engineering", "sales", "operations", "hr", "finance", "marketing"]] = None
    job_title: Optional[str] = Field(default=None, max_length=150)
    job_level: Optional[Literal["ic", "manager", "director", "executive"]] = None
    start_date: Optional[date] = None
    manager_name: Optional[str] = Field(default=None, max_length=200)
    manager_email: Optional[str] = Field(default=None, max_length=255)
    work_location: Optional[Literal["remote", "office", "hybrid"]] = None
    onboarding_status: Optional[Literal["pending", "in_progress", "completed", "blocked"]] = None


class EmployeeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_number: str
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    department: Literal["engineering", "sales", "operations", "hr", "finance", "marketing"]
    job_title: str
    job_level: Literal["ic", "manager", "director", "executive"]
    start_date: date
    manager_name: str
    manager_email: Optional[str] = None
    work_location: Literal["remote", "office", "hybrid"]
    onboarding_status: Literal["pending", "in_progress", "completed", "blocked"]
    gate1_cleared: bool
    gate1_cleared_at: Optional[datetime] = None
    gate2_cleared: bool
    gate2_cleared_at: Optional[datetime] = None
    gate3_cleared: bool
    gate3_cleared_at: Optional[datetime] = None
    gate4_cleared: bool
    gate4_cleared_at: Optional[datetime] = None
    days_until_start: int
    completion_percentage: int
    created_at: datetime
    updated_at: datetime


class EmployeeListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[EmployeeResponse]
    total: int
    page: int
    page_size: int


# Task Schemas
class TaskCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    employee_id: str
    title: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    category: Literal["document", "provisioning", "equipment", "orientation"]
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    due_date: date
    assigned_to: Optional[str] = Field(default=None, max_length=200)
    assigned_role: Optional[Literal["hr_operations", "it_operations", "it_security", "hiring_manager", "compliance", "payroll"]] = None


class TaskUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    category: Optional[Literal["document", "provisioning", "equipment", "orientation"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    status: Optional[Literal["pending", "in_progress", "completed", "blocked", "overdue"]] = None
    due_date: Optional[date] = None
    assigned_to: Optional[str] = Field(default=None, max_length=200)
    assigned_role: Optional[Literal["hr_operations", "it_operations", "it_security", "hiring_manager", "compliance", "payroll"]] = None
    completion_notes: Optional[str] = Field(default=None, max_length=500)


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_number: str
    employee_id: str
    employee_name: str
    title: str
    description: Optional[str] = None
    category: Literal["document", "provisioning", "equipment", "orientation"]
    priority: Literal["low", "medium", "high", "critical"]
    status: Literal["pending", "in_progress", "completed", "blocked", "overdue"]
    due_date: date
    assigned_to: Optional[str] = None
    assigned_role: Optional[Literal["hr_operations", "it_operations", "it_security", "hiring_manager", "compliance", "payroll"]] = None
    completion_notes: Optional[str] = None
    completed_at: Optional[datetime] = None
    is_overdue: bool
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    total: int
    page: int
    page_size: int


class TaskCompleteRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    completion_notes: Optional[str] = Field(default=None, max_length=500)


# Document Schemas
class DocumentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    employee_id: str
    document_type: Literal["i9_section1", "i9_section2", "w4", "state_tax", "direct_deposit", "background_check", "policy_acknowledgment", "emergency_contact"]
    file_name: str = Field(max_length=255)
    file_url: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=500)


class DocumentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    file_name: Optional[str] = Field(default=None, max_length=255)
    file_url: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["pending", "submitted", "verified", "rejected"]] = None
    rejection_reason: Optional[str] = Field(default=None, max_length=500)


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_id: str
    employee_name: str
    document_type: Literal["i9_section1", "i9_section2", "w4", "state_tax", "direct_deposit", "background_check", "policy_acknowledgment", "emergency_contact"]
    file_name: str
    file_url: Optional[str] = None
    status: Literal["pending", "submitted", "verified", "rejected"]
    notes: Optional[str] = None
    rejection_reason: Optional[str] = None
    verified_by: Optional[str] = None
    verified_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class DocumentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DocumentResponse]
    total: int
    page: int
    page_size: int


class DocumentVerifyRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    action: Literal["verify", "reject"]
    rejection_reason: Optional[str] = Field(default=None, max_length=500)


# Gate Approval Schema
class GateApproveRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    notes: Optional[str] = Field(default=None, max_length=500)


# Dashboard Schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_active_onboardings: int
    starting_this_week: int
    gate1_pending: int
    gate2_pending: int
    blocked_employees: int
    overdue_tasks: int
    documents_pending_review: int
    completion_rate: float


class AtRiskEmployee(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_number: str
    full_name: str
    department: str
    start_date: date
    days_until_start: int
    risk_reason: str
    current_gate: int
    blocked_tasks_count: int


class AtRiskEmployeeListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AtRiskEmployee]
    total: int
    page: int
    page_size: int


# Health Check
class HealthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str