from datetime import datetime, date
from typing import Optional, Literal, Any
from pydantic import BaseModel, ConfigDict, Field, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Application Schemas
class ApplicationCreate(BaseModel):
    applicant_first_name: str = Field(max_length=100)
    applicant_last_name: str = Field(max_length=100)
    applicant_email: EmailStr = Field(max_length=255)
    applicant_phone: str = Field(max_length=20)
    applicant_ssn: str = Field(max_length=11)
    applicant_dob: date
    applicant_address: str = Field(max_length=255)
    applicant_city: str = Field(max_length=100)
    applicant_state: str = Field(max_length=2)
    applicant_zip: str = Field(max_length=10)
    employment_status: Literal["employed", "self_employed", "unemployed", "retired"]
    employer_name: Optional[str] = Field(default=None, max_length=200)
    annual_income: float = Field(ge=0)
    monthly_expenses: Optional[float] = Field(default=None, ge=0)
    loan_amount: float = Field(ge=1000, le=100000)
    loan_purpose: Literal["debt_consolidation", "home_improvement", "major_purchase", "medical", "vehicle", "other"]
    loan_term_months: Literal[12, 24, 36, 48, 60] = 36
    fcra_consent: bool = False
    tila_acknowledged: bool = False


class ApplicationUpdate(BaseModel):
    applicant_phone: Optional[str] = Field(default=None, max_length=20)
    applicant_address: Optional[str] = Field(default=None, max_length=255)
    applicant_city: Optional[str] = Field(default=None, max_length=100)
    applicant_state: Optional[str] = Field(default=None, max_length=2)
    applicant_zip: Optional[str] = Field(default=None, max_length=10)
    employment_status: Optional[Literal["employed", "self_employed", "unemployed", "retired"]] = None
    employer_name: Optional[str] = Field(default=None, max_length=200)
    annual_income: Optional[float] = Field(default=None, ge=0)
    monthly_expenses: Optional[float] = Field(default=None, ge=0)
    loan_amount: Optional[float] = Field(default=None, ge=1000, le=100000)
    loan_purpose: Optional[Literal["debt_consolidation", "home_improvement", "major_purchase", "medical", "vehicle", "other"]] = None
    loan_term_months: Optional[Literal[12, 24, 36, 48, 60]] = None
    fcra_consent: Optional[bool] = None
    tila_acknowledged: Optional[bool] = None


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    applicant_first_name: str
    applicant_last_name: str
    applicant_email: str
    applicant_phone: str
    applicant_ssn_masked: str
    applicant_dob: date
    applicant_address: str
    applicant_city: str
    applicant_state: str
    applicant_zip: str
    employment_status: Literal["employed", "self_employed", "unemployed", "retired"]
    employer_name: Optional[str] = None
    annual_income: float
    monthly_expenses: Optional[float] = None
    loan_amount: float
    loan_purpose: Literal["debt_consolidation", "home_improvement", "major_purchase", "medical", "vehicle", "other"]
    loan_term_months: int
    status: Literal["draft", "submitted", "under_review", "approved", "rejected", "info_requested"]
    risk_tier: Optional[Literal["auto_approve", "single_review", "dual_approval", "auto_reject"]] = None
    risk_score: Optional[int] = None
    credit_score: Optional[int] = None
    dti_ratio: Optional[float] = None
    fcra_consent: bool
    tila_acknowledged: bool
    decision: Optional[Literal["approved", "rejected"]] = None
    decision_reason: Optional[str] = None
    decided_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    items: list[ApplicationResponse]
    total: int
    page: int
    page_size: int


# Document Schemas
class DocumentCreate(BaseModel):
    application_id: str
    document_type: Literal["government_id", "income_proof", "bank_statement", "address_proof"]
    file_name: str = Field(max_length=255)
    file_url: str = Field(max_length=1000)


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    document_type: Literal["government_id", "income_proof", "bank_statement", "address_proof"]
    file_name: str
    file_url: str
    validation_status: Literal["pending", "validated", "failed", "manual_review"]
    validation_score: Optional[int] = None
    validation_flag: Optional[Literal["green", "amber", "red"]] = None
    validation_notes: Optional[str] = None
    validated_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class DocumentListResponse(BaseModel):
    items: list[DocumentResponse]
    total: int
    page: int
    page_size: int


# Review Schemas
class ReviewCreate(BaseModel):
    application_id: str
    review_type: Literal["first_approval", "second_approval"]
    reviewer_id: Optional[str] = None
    due_date: Optional[datetime] = None


class ReviewUpdate(BaseModel):
    status: Optional[Literal["pending", "in_progress", "completed"]] = None
    decision: Optional[Literal["approved", "rejected", "request_info"]] = None
    decision_notes: Optional[str] = Field(default=None, max_length=2000)
    denial_reason_code: Optional[str] = Field(default=None, max_length=50)


class ReviewResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    review_type: Literal["first_approval", "second_approval"]
    reviewer_id: Optional[str] = None
    reviewer_name: Optional[str] = None
    status: Literal["pending", "in_progress", "completed"]
    decision: Optional[Literal["approved", "rejected", "request_info"]] = None
    decision_notes: Optional[str] = None
    denial_reason_code: Optional[str] = None
    due_date: Optional[datetime] = None
    is_overdue: bool
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ReviewListResponse(BaseModel):
    items: list[ReviewResponse]
    total: int
    page: int
    page_size: int


class ReviewAssignRequest(BaseModel):
    reviewer_id: str


# Notification Schemas
class NotificationCreate(BaseModel):
    recipient_id: str
    application_id: Optional[str] = None
    notification_type: Literal["application_submitted", "document_validated", "review_started", "info_requested", "decision_made"]
    title: str = Field(max_length=200)
    message: str = Field(max_length=1000)


class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    recipient_id: str
    application_id: Optional[str] = None
    notification_type: Literal["application_submitted", "document_validated", "review_started", "info_requested", "decision_made"]
    title: str
    message: str
    is_read: bool
    read_at: Optional[datetime] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    items: list[NotificationResponse]
    total: int
    page: int
    page_size: int


class MarkAllReadRequest(BaseModel):
    recipient_id: str


class MarkAllReadResponse(BaseModel):
    updated_count: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    total_applications: int
    pending_review: int
    approved_this_month: int
    rejected_this_month: int
    average_review_time_hours: float
    overdue_reviews: int
    applications_by_status: dict[str, int]
    applications_by_risk_tier: dict[str, int]


# Health Check
class HealthResponse(BaseModel):
    status: str