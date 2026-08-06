from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, field_validator
import re


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Lead Schemas
class LeadCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    full_name: str = Field(..., min_length=2, max_length=200)
    email: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=30)
    company_name: str = Field(..., min_length=2, max_length=200)
    industry: Literal["technology", "healthcare", "finance", "manufacturing", "retail", "education", "government", "other"]
    lead_source: Literal["website", "referral", "trade_show", "cold_call", "social_media", "advertising", "partner", "other"]
    budget_range: Literal["under_10k", "10k_50k", "50k_100k", "100k_500k", "over_500k"]
    timeline: Literal["immediate", "1_3_months", "3_6_months", "6_12_months", "over_12_months"]
    product_interest: Literal["crm", "erp", "analytics", "marketing_automation", "customer_service", "field_service", "multiple"]
    decision_authority: Literal["decision_maker", "influencer", "evaluator", "end_user"]
    qualification_notes: str = Field(..., min_length=50, max_length=2000)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        email_pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
        if not re.match(email_pattern, v):
            raise ValueError("Invalid email format")
        return v

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        phone_pattern = r"^[+]?[0-9\s\-()]{7,30}$"
        if not re.match(phone_pattern, v):
            raise ValueError("Invalid phone format")
        return v


class LeadUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    full_name: Optional[str] = Field(None, min_length=2, max_length=200)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=30)
    company_name: Optional[str] = Field(None, min_length=2, max_length=200)
    industry: Optional[Literal["technology", "healthcare", "finance", "manufacturing", "retail", "education", "government", "other"]] = None
    lead_source: Optional[Literal["website", "referral", "trade_show", "cold_call", "social_media", "advertising", "partner", "other"]] = None
    budget_range: Optional[Literal["under_10k", "10k_50k", "50k_100k", "100k_500k", "over_500k"]] = None
    timeline: Optional[Literal["immediate", "1_3_months", "3_6_months", "6_12_months", "over_12_months"]] = None
    product_interest: Optional[Literal["crm", "erp", "analytics", "marketing_automation", "customer_service", "field_service", "multiple"]] = None
    decision_authority: Optional[Literal["decision_maker", "influencer", "evaluator", "end_user"]] = None
    qualification_notes: Optional[str] = Field(None, min_length=50, max_length=2000)
    status: Optional[Literal["new", "pending_review", "in_progress", "qualified", "disqualified"]] = None

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        email_pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
        if not re.match(email_pattern, v):
            raise ValueError("Invalid email format")
        return v

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        phone_pattern = r"^[+]?[0-9\s\-()]{7,30}$"
        if not re.match(phone_pattern, v):
            raise ValueError("Invalid phone format")
        return v


class LeadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    full_name: str
    email: str
    phone: str
    company_name: str
    industry: str
    lead_source: str
    budget_range: str
    timeline: str
    product_interest: str
    decision_authority: str
    qualification_notes: str
    quality_score: int
    status: Literal["new", "pending_review", "in_progress", "qualified", "disqualified"]
    assigned_to_id: Optional[str] = None
    assigned_to_name: Optional[str] = None
    submitted_by_id: Optional[str] = None
    submitted_by_name: Optional[str] = None
    assignment_reason: Optional[str] = None
    assignment_notes: Optional[str] = None
    assignment_date: Optional[datetime] = None
    submitted_at: Optional[datetime] = None
    reassignment_count: int = 0
    created_at: datetime
    updated_at: datetime


class LeadAssignment(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    assigned_to_id: str
    assignment_reason: Literal["territory", "expertise", "availability", "other"]
    assignment_notes: Optional[str] = Field(None, max_length=1000)


class QualityScoreBreakdown(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_score: int = Field(..., ge=0, le=100)
    field_completeness_score: int = Field(..., ge=0, le=40)
    budget_score: int = Field(..., ge=0, le=25)
    timeline_score: int = Field(..., ge=0, le=20)
    authority_score: int = Field(..., ge=0, le=15)
    is_submittable: bool
    missing_fields: List[str]


class AssignmentHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    lead_id: str
    previous_owner_id: Optional[str] = None
    previous_owner_name: Optional[str] = None
    new_owner_id: str
    new_owner_name: str
    assignment_reason: str
    assignment_notes: Optional[str] = None
    assigned_by_id: str
    assigned_by_name: str
    created_at: datetime


class LeadListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[LeadResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Team Member Schemas
class TeamMemberCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    full_name: str = Field(..., min_length=2, max_length=200)
    email: str = Field(..., max_length=255)
    role: Literal["sales_rep", "manager"]
    is_active: bool = True

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        email_pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
        if not re.match(email_pattern, v):
            raise ValueError("Invalid email format")
        return v


class TeamMemberUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    full_name: Optional[str] = Field(None, min_length=2, max_length=200)
    email: Optional[str] = Field(None, max_length=255)
    role: Optional[Literal["sales_rep", "manager"]] = None
    is_active: Optional[bool] = None

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        email_pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
        if not re.match(email_pattern, v):
            raise ValueError("Invalid email format")
        return v


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    full_name: str
    email: str
    role: Literal["sales_rep", "manager"]
    is_active: bool
    active_leads_count: int = 0
    total_assigned_count: int = 0
    has_high_workload: bool = False
    created_at: datetime
    updated_at: datetime


class TeamMemberListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TeamMemberResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Notification Schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    recipient_id: str
    notification_type: Literal["lead_submitted", "lead_assigned", "assignment_confirmed"]
    title: str
    message: str
    lead_id: Optional[str] = None
    is_read: bool = False
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    total: int
    unread_count: int
    page: int
    page_size: int
    total_pages: int


class MarkAllReadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    marked_count: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_leads: int = 0
    pending_review_count: int = 0
    in_progress_count: int = 0
    qualified_count: int = 0
    disqualified_count: int = 0
    average_quality_score: float = 0.0
    leads_submitted_today: int = 0
    leads_assigned_today: int = 0