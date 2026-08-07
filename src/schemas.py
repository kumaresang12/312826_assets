from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, ConfigDict, EmailStr


# Enums as Literals
ProductCategory = Literal[
    "enterprise_software",
    "cloud_services",
    "professional_services",
    "support_maintenance",
    "multiple_unclear",
]

LeadSource = Literal["website", "referral", "cold_outreach", "event", "partner", "other"]

LeadStatus = Literal[
    "new", "contacted", "engaged", "qualified", "converted", "nurture", "disqualified"
]

Priority = Literal["P0", "P1", "P2", "P3", "P4"]

BudgetRange = Literal[
    "under_10k", "10k_50k", "50k_100k", "100k_500k", "over_500k", "unknown"
]

PurchaseTimeline = Literal[
    "immediate", "1_3_months", "3_6_months", "6_12_months", "exploring"
]

Team = Literal["enterprise", "cloud", "services", "customer_success"]

TaskType = Literal["email", "call", "meeting", "demo"]

TaskStatus = Literal["pending", "completed", "skipped", "overdue"]


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Lead Schemas
class LeadCreate(BaseModel):
    first_name: str = Field(..., min_length=2, max_length=50)
    last_name: str = Field(..., min_length=2, max_length=50)
    email: EmailStr = Field(..., max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    company_name: Optional[str] = Field(default=None, max_length=100)
    company_size: Optional[int] = Field(default=None, ge=1)
    job_title: Optional[str] = Field(default=None, max_length=100)
    product_category: ProductCategory
    lead_source: Optional[LeadSource] = None
    budget_range: Optional[BudgetRange] = None
    purchase_timeline: Optional[PurchaseTimeline] = None
    notes: Optional[str] = Field(default=None, max_length=2000)
    marketing_consent: bool = False


class LeadUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, min_length=2, max_length=50)
    last_name: Optional[str] = Field(default=None, min_length=2, max_length=50)
    phone: Optional[str] = Field(default=None, max_length=20)
    company_name: Optional[str] = Field(default=None, max_length=100)
    company_size: Optional[int] = Field(default=None, ge=1)
    job_title: Optional[str] = Field(default=None, max_length=100)
    product_category: Optional[ProductCategory] = None
    status: Optional[LeadStatus] = None
    budget_range: Optional[BudgetRange] = None
    purchase_timeline: Optional[PurchaseTimeline] = None
    notes: Optional[str] = Field(default=None, max_length=2000)
    marketing_consent: Optional[bool] = None


class LeadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    lead_number: str
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    company_name: Optional[str] = None
    company_size: Optional[int] = None
    job_title: Optional[str] = None
    product_category: ProductCategory
    lead_source: Optional[LeadSource] = None
    status: LeadStatus
    priority: Priority
    budget_range: Optional[BudgetRange] = None
    purchase_timeline: Optional[PurchaseTimeline] = None
    notes: Optional[str] = None
    marketing_consent: bool
    assigned_to_id: Optional[str] = None
    assigned_to_name: Optional[str] = None
    sla_deadline: Optional[datetime] = None
    is_sla_breached: bool
    created_at: datetime
    updated_at: datetime


class LeadListResponse(BaseModel):
    items: List[LeadResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ReassignRequest(BaseModel):
    sales_rep_id: str
    reason: Optional[str] = Field(default=None, max_length=500)


# Sales Rep Schemas
class SalesRepCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr = Field(..., max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    team: Team
    max_capacity: int = Field(default=20, ge=1, le=50)
    is_active: bool = True


class SalesRepUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    team: Optional[Team] = None
    max_capacity: Optional[int] = Field(default=None, ge=1, le=50)
    is_active: Optional[bool] = None


class SalesRepResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    email: str
    phone: Optional[str] = None
    team: Team
    max_capacity: int
    active_leads_count: int
    capacity_percentage: float
    is_active: bool
    created_at: datetime
    updated_at: datetime


class SalesRepListResponse(BaseModel):
    items: List[SalesRepResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Follow-Up Task Schemas
class FollowUpTaskCreate(BaseModel):
    lead_id: str
    task_type: TaskType
    description: str = Field(..., min_length=5, max_length=500)
    due_date: datetime
    assigned_to_id: Optional[str] = None


class FollowUpTaskUpdate(BaseModel):
    task_type: Optional[TaskType] = None
    description: Optional[str] = Field(default=None, min_length=5, max_length=500)
    due_date: Optional[datetime] = None
    assigned_to_id: Optional[str] = None
    status: Optional[TaskStatus] = None


class FollowUpTaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    lead_id: str
    lead_name: Optional[str] = None
    lead_company: Optional[str] = None
    task_type: TaskType
    description: str
    status: TaskStatus
    due_date: datetime
    completed_at: Optional[datetime] = None
    completion_notes: Optional[str] = None
    assigned_to_id: Optional[str] = None
    assigned_to_name: Optional[str] = None
    sequence_step: Optional[int] = None
    is_automated: bool
    created_at: datetime
    updated_at: datetime


class FollowUpTaskListResponse(BaseModel):
    items: List[FollowUpTaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class CompleteTaskRequest(BaseModel):
    notes: Optional[str] = Field(default=None, max_length=1000)


# Dashboard Schemas
class TeamCapacity(BaseModel):
    team: str
    total_reps: int
    active_reps: int
    total_leads: int
    avg_capacity_percentage: float


class DashboardSummary(BaseModel):
    total_leads: int
    new_leads_today: int
    leads_by_status: dict[str, int]
    leads_by_product: dict[str, int]
    pending_tasks: int
    overdue_tasks: int
    sla_breached_leads: int
    team_capacity: List[TeamCapacity]