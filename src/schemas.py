"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field, EmailStr


# Enums as Literals
ProductCategory = Literal["enterprise_software", "cloud_services", "professional_services", "support_maintenance"]
BudgetRange = Literal["under_10k", "10k_50k", "50k_100k", "100k_500k", "over_500k"]
PurchaseTimeline = Literal["immediate", "1_3_months", "3_6_months", "6_12_months", "exploring"]
LeadSource = Literal["website", "referral", "trade_show", "cold_outreach", "partner", "other"]
LeadStatus = Literal["new", "assigned", "contacted", "qualified", "disqualified", "converted"]
LeadPriority = Literal["low", "medium", "high", "urgent"]
Team = Literal["enterprise_software", "cloud_services", "professional_services", "support_maintenance", "management"]
TaskType = Literal["email", "call", "meeting", "manual"]
TaskStatus = Literal["pending", "completed", "skipped", "overdue"]


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Lead Schemas
class LeadBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: EmailStr = Field(..., max_length=255)
    first_name: str = Field(..., min_length=2, max_length=50)
    last_name: str = Field(..., min_length=2, max_length=50)
    company_name: Optional[str] = Field(default=None, max_length=200)
    company_size: Optional[int] = Field(default=None, ge=1)
    phone: Optional[str] = Field(default=None, max_length=20)
    product_category: ProductCategory
    budget_range: Optional[BudgetRange] = None
    purchase_timeline: Optional[PurchaseTimeline] = None
    marketing_consent: bool = False
    notes: Optional[str] = Field(default=None, max_length=2000)


class LeadCreateRequest(LeadBase):
    source: LeadSource = "website"


class LeadUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: Optional[EmailStr] = Field(default=None, max_length=255)
    first_name: Optional[str] = Field(default=None, min_length=2, max_length=50)
    last_name: Optional[str] = Field(default=None, min_length=2, max_length=50)
    company_name: Optional[str] = Field(default=None, max_length=200)
    company_size: Optional[int] = Field(default=None, ge=1)
    phone: Optional[str] = Field(default=None, max_length=20)
    product_category: Optional[ProductCategory] = None
    budget_range: Optional[BudgetRange] = None
    purchase_timeline: Optional[PurchaseTimeline] = None
    status: Optional[LeadStatus] = None
    priority: Optional[LeadPriority] = None
    marketing_consent: Optional[bool] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class LeadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    lead_number: str
    email: str
    first_name: str
    last_name: str
    company_name: Optional[str] = None
    company_size: Optional[int] = None
    phone: Optional[str] = None
    product_category: ProductCategory
    budget_range: Optional[BudgetRange] = None
    purchase_timeline: Optional[PurchaseTimeline] = None
    source: LeadSource
    status: LeadStatus
    priority: LeadPriority
    marketing_consent: bool
    notes: Optional[str] = None
    assigned_to_id: Optional[str] = None
    assigned_to_name: Optional[str] = None
    assigned_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class LeadListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[LeadResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class LeadAssignRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    sales_rep_id: str


# Sales Rep Schemas
class SalesRepBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr = Field(..., max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    team: Team


class SalesRepCreateRequest(SalesRepBase):
    max_active_leads: int = Field(default=20, ge=1, le=100)
    is_active: bool = True


class SalesRepUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    email: Optional[EmailStr] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    team: Optional[Team] = None
    max_active_leads: Optional[int] = Field(default=None, ge=1, le=100)
    is_active: Optional[bool] = None


class SalesRepResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    phone: Optional[str] = None
    team: Team
    max_active_leads: int
    active_leads_count: int
    is_active: bool
    created_at: datetime
    updated_at: datetime


class SalesRepListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[SalesRepResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Follow-Up Task Schemas
class FollowUpTaskBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_type: TaskType
    title: str = Field(..., min_length=2, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    due_date: datetime


class FollowUpTaskCreateRequest(FollowUpTaskBase):
    lead_id: str
    assigned_to_id: Optional[str] = None


class FollowUpTaskUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_type: Optional[TaskType] = None
    title: Optional[str] = Field(default=None, min_length=2, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    due_date: Optional[datetime] = None
    status: Optional[TaskStatus] = None
    assigned_to_id: Optional[str] = None


class FollowUpTaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    lead_id: str
    lead_name: str
    task_type: TaskType
    title: str
    description: Optional[str] = None
    due_date: datetime
    status: TaskStatus
    assigned_to_id: Optional[str] = None
    assigned_to_name: Optional[str] = None
    completion_notes: Optional[str] = None
    completed_at: Optional[datetime] = None
    is_overdue: bool
    created_at: datetime
    updated_at: datetime


class FollowUpTaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FollowUpTaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class TaskCompleteRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    notes: Optional[str] = Field(default=None, max_length=1000)


# Dashboard Schemas
class TopRepSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    active_leads: int


class DashboardSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_leads: int
    leads_today: int
    unassigned_leads: int
    pending_tasks: int
    overdue_tasks: int
    leads_by_status: dict[str, int]
    leads_by_product_category: dict[str, int]
    top_reps: List[TopRepSummary]