from pydantic import BaseModel, ConfigDict, Field, EmailStr
from typing import Optional, List, Literal, Any
from datetime import datetime, date


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Employee Schemas
class EmployeeBase(BaseModel):
    employee_number: str = Field(max_length=20)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    department: str = Field(max_length=100)
    job_title: str = Field(max_length=150)
    manager_id: Optional[str] = None
    hire_date: date
    status: Literal["active", "on_leave", "terminated"] = "active"


class EmployeeCreate(BaseModel):
    employee_number: str = Field(max_length=20)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    department: str = Field(max_length=100)
    job_title: str = Field(max_length=150)
    manager_id: Optional[str] = None
    hire_date: date
    status: Literal["active", "on_leave", "terminated"] = "active"


class EmployeeUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    department: Optional[str] = Field(default=None, max_length=100)
    job_title: Optional[str] = Field(default=None, max_length=150)
    manager_id: Optional[str] = None
    status: Optional[Literal["active", "on_leave", "terminated"]] = None


class EmployeeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_number: str
    first_name: str
    last_name: str
    email: str
    department: str
    job_title: str
    manager_id: Optional[str] = None
    hire_date: date
    status: Literal["active", "on_leave", "terminated"]
    created_at: datetime
    updated_at: datetime


class EmployeeListResponse(BaseModel):
    items: List[EmployeeResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Training Program Schemas
class TrainingProgramBase(BaseModel):
    program_code: str = Field(max_length=20)
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    compliance_framework: Literal["SOX", "HIPAA", "GDPR", "ISO_27001", "OSHA"]
    duration_minutes: int = Field(ge=1)
    passing_score: int = Field(ge=0, le=100)
    validity_months: int = Field(ge=1)
    is_active: bool = True


class TrainingProgramCreate(BaseModel):
    program_code: str = Field(max_length=20)
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    compliance_framework: Literal["SOX", "HIPAA", "GDPR", "ISO_27001", "OSHA"]
    duration_minutes: int = Field(ge=1)
    passing_score: int = Field(ge=0, le=100)
    validity_months: int = Field(ge=1)
    is_active: bool = True


class TrainingProgramUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    duration_minutes: Optional[int] = Field(default=None, ge=1)
    passing_score: Optional[int] = Field(default=None, ge=0, le=100)
    validity_months: Optional[int] = Field(default=None, ge=1)
    is_active: Optional[bool] = None


class TrainingProgramResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    program_code: str
    name: str
    description: Optional[str] = None
    compliance_framework: Literal["SOX", "HIPAA", "GDPR", "ISO_27001", "OSHA"]
    duration_minutes: int
    passing_score: int
    validity_months: int
    is_active: bool
    created_at: datetime
    updated_at: datetime


class TrainingProgramListResponse(BaseModel):
    items: List[TrainingProgramResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Assignment Schemas
class AssignmentBase(BaseModel):
    employee_id: str
    program_id: str
    assigned_date: Optional[date] = None
    due_date: date


class AssignmentCreate(BaseModel):
    employee_id: str
    program_id: str
    assigned_date: Optional[date] = None
    due_date: date


class AssignmentUpdate(BaseModel):
    due_date: Optional[date] = None
    status: Optional[Literal["not_started", "in_progress", "completed", "overdue"]] = None


class AssignmentCompletion(BaseModel):
    score: int = Field(ge=0, le=100)
    time_spent_minutes: int = Field(ge=1)


class DueDateExtensionRequest(BaseModel):
    new_due_date: date
    reason: str = Field(max_length=500)


class AssignmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_id: str
    program_id: str
    assigned_date: date
    due_date: date
    status: Literal["not_started", "in_progress", "completed", "overdue"]
    completion_date: Optional[datetime] = None
    score: Optional[int] = None
    time_spent_minutes: Optional[int] = None
    days_overdue: int = 0
    employee_name: Optional[str] = None
    program_name: Optional[str] = None
    compliance_framework: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AssignmentListResponse(BaseModel):
    items: List[AssignmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Escalation Schemas
class EscalationBase(BaseModel):
    assignment_id: str
    tier: Literal[1, 2, 3]
    escalated_to: str = Field(max_length=255)
    escalation_reason: str = Field(max_length=500)


class EscalationCreate(BaseModel):
    assignment_id: str
    tier: Literal[1, 2, 3]
    escalated_to: str = Field(max_length=255)
    escalation_reason: str = Field(max_length=500)


class EscalationUpdate(BaseModel):
    status: Optional[Literal["pending", "acknowledged", "resolved"]] = None
    escalated_to: Optional[str] = Field(default=None, max_length=255)


class EscalationResolution(BaseModel):
    resolution_notes: str = Field(max_length=1000)


class EscalationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    assignment_id: str
    tier: Literal[1, 2, 3]
    status: Literal["pending", "acknowledged", "resolved"]
    escalated_to: str
    escalation_reason: str
    sla_deadline: datetime
    resolution_notes: Optional[str] = None
    resolved_at: Optional[datetime] = None
    employee_name: Optional[str] = None
    program_name: Optional[str] = None
    days_overdue: int = 0
    created_at: datetime
    updated_at: datetime


class EscalationListResponse(BaseModel):
    items: List[EscalationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardSummary(BaseModel):
    total_employees: int
    total_assignments: int
    completed_assignments: int
    overdue_assignments: int
    in_progress_assignments: int
    overall_completion_rate: float
    on_time_completion_rate: float
    pending_escalations: int
    assignments_due_this_week: int


class ComplianceByFramework(BaseModel):
    framework: Literal["SOX", "HIPAA", "GDPR", "ISO_27001", "OSHA"]
    total_assignments: int
    completed: int
    overdue: int
    compliance_rate: float


class ComplianceByFrameworkResponse(BaseModel):
    items: List[ComplianceByFramework]