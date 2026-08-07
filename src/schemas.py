from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Lead Schemas
class LeadBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(default=None, max_length=50)
    company: str = Field(max_length=200)
    job_title: Optional[str] = Field(default=None, max_length=150)
    territory: str = Field(max_length=100)
    lead_score: int = Field(ge=0, le=100)
    expected_revenue: Optional[float] = Field(default=None, ge=0)
    source: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = None


class LeadCreate(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(default=None, max_length=50)
    company: str = Field(max_length=200)
    job_title: Optional[str] = Field(default=None, max_length=150)
    territory: str = Field(max_length=100)
    lead_score: int = Field(ge=0, le=100)
    expected_revenue: Optional[float] = Field(default=None, ge=0)
    source: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = None


class LeadUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=50)
    company: Optional[str] = Field(default=None, max_length=200)
    job_title: Optional[str] = Field(default=None, max_length=150)
    territory: Optional[str] = Field(default=None, max_length=100)
    lead_score: Optional[int] = Field(default=None, ge=0, le=100)
    expected_revenue: Optional[float] = Field(default=None, ge=0)
    expected_revenue_validated: Optional[bool] = None
    source: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = None


class LeadAssignment(BaseModel):
    assigned_rep_id: str


class PriorityOverride(BaseModel):
    priority: Literal['Hot', 'Warm', 'Cold', 'Unqualified']
    reason: str = Field(max_length=500)


class LeadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    company: str
    job_title: Optional[str] = None
    territory: str
    lead_score: int
    expected_revenue: Optional[float] = None
    expected_revenue_validated: bool = False
    priority: Literal['Hot', 'Warm', 'Cold', 'Unqualified']
    priority_score: float
    assignment_tier: Literal['Senior', 'Standard', 'Queue', 'Unassigned']
    assigned_rep_id: Optional[str] = None
    assigned_rep_name: Optional[str] = None
    assignment_timestamp: Optional[datetime] = None
    priority_override: bool = False
    override_reason: Optional[str] = None
    source: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class LeadListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[LeadResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Task Schemas
class TaskCreate(BaseModel):
    lead_id: str
    assigned_rep_id: Optional[str] = None
    task_type: Literal['Phone Call', 'Email', 'Demo', 'Follow-up', 'Check-in']
    title: str = Field(max_length=200)
    description: Optional[str] = None
    priority: Literal['Urgent', 'High', 'Normal', 'Low'] = 'Normal'
    due_at: datetime


class TaskUpdate(BaseModel):
    assigned_rep_id: Optional[str] = None
    task_type: Optional[Literal['Phone Call', 'Email', 'Demo', 'Follow-up', 'Check-in']] = None
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = None
    status: Optional[Literal['Pending', 'In Progress', 'Completed', 'Overdue', 'Escalated']] = None
    priority: Optional[Literal['Urgent', 'High', 'Normal', 'Low']] = None
    due_at: Optional[datetime] = None


class TaskCompletion(BaseModel):
    completion_notes: Optional[str] = None


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    lead_id: str
    lead_name: Optional[str] = None
    assigned_rep_id: Optional[str] = None
    assigned_rep_name: Optional[str] = None
    task_type: Literal['Phone Call', 'Email', 'Demo', 'Follow-up', 'Check-in']
    title: str
    description: Optional[str] = None
    status: Literal['Pending', 'In Progress', 'Completed', 'Overdue', 'Escalated']
    priority: Literal['Urgent', 'High', 'Normal', 'Low']
    due_at: datetime
    completed_at: Optional[datetime] = None
    completion_notes: Optional[str] = None
    escalation_count: int = 0
    last_escalated_at: Optional[datetime] = None
    is_overdue: bool = False
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Sales Rep Schemas
class SalesRepCreate(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(default=None, max_length=50)
    tier: Literal['Senior', 'Standard']
    territory: str = Field(max_length=100)
    max_hot_leads: int = Field(default=15, ge=0)
    max_warm_leads: int = Field(default=25, ge=0)


class SalesRepUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=50)
    tier: Optional[Literal['Senior', 'Standard']] = None
    territory: Optional[str] = Field(default=None, max_length=100)
    is_active: Optional[bool] = None
    max_hot_leads: Optional[int] = Field(default=None, ge=0)
    max_warm_leads: Optional[int] = Field(default=None, ge=0)


class SalesRepResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    tier: Literal['Senior', 'Standard']
    territory: str
    is_active: bool = True
    max_hot_leads: int = 15
    max_warm_leads: int = 25
    current_hot_leads: int = 0
    current_warm_leads: int = 0
    created_at: datetime
    updated_at: datetime


class SalesRepListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[SalesRepResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class WorkloadStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    rep_id: str
    rep_name: str
    current_hot_leads: int
    max_hot_leads: int
    current_warm_leads: int
    max_warm_leads: int
    pending_tasks: int
    overdue_tasks: int
    hot_capacity_percent: float
    warm_capacity_percent: float


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_leads: int
    hot_leads: int
    warm_leads: int
    cold_leads: int
    unassigned_leads: int
    total_tasks: int
    pending_tasks: int
    overdue_tasks: int
    completed_tasks_today: int
    active_reps: int
    total_expected_revenue: float