from pydantic import BaseModel, ConfigDict, Field, EmailStr
from typing import Optional, List, Literal, Any
from datetime import datetime, date


class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Application Schemas
class ApplicationCreate(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: EmailStr = Field(max_length=255)
    phone: str = Field(max_length=20)
    date_of_birth: date
    ssn: str = Field(max_length=11)
    address_street: str = Field(max_length=255)
    address_city: str = Field(max_length=100)
    address_state: str = Field(max_length=2)
    address_zip: str = Field(max_length=10)
    employment_status: Literal["employed", "self_employed", "unemployed", "retired"]
    employer_name: Optional[str] = Field(default=None, max_length=200)
    job_title: Optional[str] = Field(default=None, max_length=100)
    years_employed: Optional[int] = Field(default=None, ge=0)
    annual_income: float = Field(ge=0)
    monthly_expenses: Optional[float] = Field(default=None, ge=0)
    loan_amount: float = Field(ge=1000, le=100000)
    loan_purpose: Literal["debt_consolidation", "home_improvement", "major_purchase", "medical", "education", "other"]
    loan_term_months: Literal[12, 24, 36, 48, 60]


class ApplicationUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[EmailStr] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    address_street: Optional[str] = Field(default=None, max_length=255)
    address_city: Optional[str] = Field(default=None, max_length=100)
    address_state: Optional[str] = Field(default=None, max_length=2)
    address_zip: Optional[str] = Field(default=None, max_length=10)
    employment_status: Optional[Literal["employed", "self_employed", "unemployed", "retired"]] = None
    employer_name: Optional[str] = Field(default=None, max_length=200)
    job_title: Optional[str] = Field(default=None, max_length=100)
    years_employed: Optional[int] = Field(default=None, ge=0)
    annual_income: Optional[float] = Field(default=None, ge=0)
    monthly_expenses: Optional[float] = Field(default=None, ge=0)
    loan_amount: Optional[float] = Field(default=None, ge=1000, le=100000)
    loan_purpose: Optional[Literal["debt_consolidation", "home_improvement", "major_purchase", "medical", "education", "other"]] = None
    loan_term_months: Optional[Literal[12, 24, 36, 48, 60]] = None


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    first_name: str
    last_name: str
    email: str
    phone: str
    date_of_birth: date
    ssn_masked: str
    address_street: str
    address_city: str
    address_state: str
    address_zip: str
    employment_status: Literal["employed", "self_employed", "unemployed", "retired"]
    employer_name: Optional[str] = None
    job_title: Optional[str] = None
    years_employed: Optional[int] = None
    annual_income: float
    monthly_expenses: Optional[float] = None
    loan_amount: float
    loan_purpose: Literal["debt_consolidation", "home_improvement", "major_purchase", "medical", "education", "other"]
    loan_term_months: int
    status: Literal["draft", "submitted", "under_review", "pending_approval", "approved", "rejected"]
    risk_tier: Optional[Literal["low", "medium", "high", "very_high"]] = None
    credit_score: Optional[int] = None
    dti_ratio: Optional[float] = None
    assigned_reviewer_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    items: List[ApplicationResponse]
    total: int
    page: int
    page_size: int


# Document Schemas
class DocumentCreate(BaseModel):
    document_type: Literal["id_document", "proof_of_income", "bank_statement", "proof_of_address", "other"]
    file_name: str = Field(max_length=255)
    file_url: str = Field(max_length=1000)


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    document_type: Literal["id_document", "proof_of_income", "bank_statement", "proof_of_address", "other"]
    file_name: str
    file_url: str
    validation_status: Literal["pending", "validated", "failed", "manual_review"]
    validation_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DocumentListResponse(BaseModel):
    items: List[DocumentResponse]


# Review Schemas
class ReviewUpdate(BaseModel):
    status: Optional[Literal["pending", "in_progress", "completed"]] = None
    priority: Optional[Literal["low", "medium", "high", "urgent"]] = None


class ReviewResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    application: Optional[ApplicationResponse] = None
    review_type: Literal["single", "dual_first", "dual_second"]
    status: Literal["pending", "in_progress", "completed"]
    priority: Literal["low", "medium", "high", "urgent"]
    reviewer_id: Optional[str] = None
    reviewer_name: Optional[str] = None
    sla_due_at: datetime
    is_sla_breached: bool
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ReviewListResponse(BaseModel):
    items: List[ReviewResponse]
    total: int
    page: int
    page_size: int


class ReviewAssignRequest(BaseModel):
    reviewer_id: str


class ReviewDecisionCreate(BaseModel):
    decision_type: Literal["approve", "reject", "request_info"]
    notes: str = Field(max_length=2000)
    conditions: Optional[str] = Field(default=None, max_length=1000)
    rejection_reasons: Optional[List[str]] = None


# Decision Schemas
class DecisionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    review_id: str
    decision_type: Literal["approve", "reject", "request_info"]
    notes: str
    conditions: Optional[str] = None
    rejection_reasons: Optional[List[str]] = None
    decided_by_id: str
    decided_by_name: str
    created_at: datetime


class DecisionListResponse(BaseModel):
    items: List[DecisionResponse]
    total: int
    page: int
    page_size: int


# User Schemas
class UserCreate(BaseModel):
    email: EmailStr = Field(max_length=255)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    role: Literal["applicant", "underwriter", "senior_underwriter", "manager", "compliance_officer"]


class UserUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    role: Optional[Literal["applicant", "underwriter", "senior_underwriter", "manager", "compliance_officer"]] = None
    is_active: Optional[bool] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: str
    last_name: str
    full_name: str
    role: Literal["applicant", "underwriter", "senior_underwriter", "manager", "compliance_officer"]
    is_active: bool
    created_at: datetime
    updated_at: datetime


class UserListResponse(BaseModel):
    items: List[UserResponse]
    total: int
    page: int
    page_size: int


# Notification Schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    notification_type: Literal["status_change", "assignment", "sla_warning", "decision", "document_required"]
    title: str
    message: str
    reference_type: Literal["application", "review", "document"]
    reference_id: str
    is_read: bool
    created_at: datetime


class NotificationListResponse(BaseModel):
    items: List[NotificationResponse]
    total: int
    page: int
    page_size: int


class MarkAllReadResponse(BaseModel):
    updated_count: int


# Business Rule Schemas
class BusinessRuleCreate(BaseModel):
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    rule_type: Literal["approval_threshold", "routing", "sla", "validation"]
    condition: str = Field(max_length=2000)
    action: str = Field(max_length=1000)
    priority: int = Field(default=50, ge=1, le=100)
    is_active: bool = True


class BusinessRuleUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    rule_type: Optional[Literal["approval_threshold", "routing", "sla", "validation"]] = None
    condition: Optional[str] = Field(default=None, max_length=2000)
    action: Optional[str] = Field(default=None, max_length=1000)
    priority: Optional[int] = Field(default=None, ge=1, le=100)
    is_active: Optional[bool] = None


class BusinessRuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    rule_type: Literal["approval_threshold", "routing", "sla", "validation"]
    condition: str
    action: str
    priority: int
    is_active: bool
    created_at: datetime
    updated_at: datetime


class BusinessRuleListResponse(BaseModel):
    items: List[BusinessRuleResponse]
    total: int
    page: int
    page_size: int


# Dashboard Schemas
class StatusCount(BaseModel):
    status: str
    count: int


class RiskTierCount(BaseModel):
    risk_tier: str
    count: int


class DashboardStats(BaseModel):
    total_applications: int
    pending_review: int
    approved_today: int
    rejected_today: int
    average_processing_time_hours: float
    sla_breach_count: int
    applications_by_status: List[StatusCount]
    applications_by_risk_tier: List[RiskTierCount]


class HealthResponse(BaseModel):
    status: str