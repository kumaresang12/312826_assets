from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr, field_validator


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Application Schemas
class ApplicationCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    ssn_last_four: Optional[str] = Field(default=None, min_length=4, max_length=4)
    date_of_birth: date
    intake_channel: Literal["manual_entry", "self_service", "document_upload", "common_app", "state_clearinghouse"]
    previous_institution: Optional[str] = Field(default=None, max_length=255)
    previous_gpa: Optional[float] = Field(default=None, ge=0, le=5)
    gpa_scale: Optional[Literal["4.0", "5.0", "100"]] = None
    intended_major: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=2000)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        if "@" not in v or "." not in v:
            raise ValueError("Invalid email format")
        return v.lower()


class ApplicationUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    ssn_last_four: Optional[str] = Field(default=None, min_length=4, max_length=4)
    date_of_birth: Optional[date] = None
    previous_institution: Optional[str] = Field(default=None, max_length=255)
    previous_gpa: Optional[float] = Field(default=None, ge=0, le=5)
    gpa_scale: Optional[Literal["4.0", "5.0", "100"]] = None
    intended_major: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=2000)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        if "@" not in v or "." not in v:
            raise ValueError("Invalid email format")
        return v.lower()


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    ssn_last_four: Optional[str] = None
    date_of_birth: date
    intake_channel: Literal["manual_entry", "self_service", "document_upload", "common_app", "state_clearinghouse"]
    status: Literal["draft", "submitted", "under_review", "approved", "rejected", "withdrawn"]
    previous_institution: Optional[str] = None
    previous_gpa: Optional[float] = None
    gpa_scale: Optional[str] = None
    normalized_gpa: Optional[float] = None
    intended_major: Optional[str] = None
    total_transfer_credits: int = 0
    duplicate_flag: bool = False
    eligibility_status: Optional[Literal["pending", "passed", "failed", "needs_review"]] = None
    notes: Optional[str] = None
    submitted_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Eligibility Schemas
class EligibilityRuleResult(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    rule_code: str
    rule_name: str
    status: Literal["passed", "failed", "warning"]
    message: str


class EligibilityResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    application_id: str
    overall_status: Literal["passed", "failed", "needs_review"]
    rules_checked: List[EligibilityRuleResult]
    checked_at: datetime


# Review Item Schemas
class ReviewItemUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    priority: Optional[Literal["low", "medium", "high", "urgent"]] = None
    assigned_to: Optional[str] = None
    details: Optional[str] = Field(default=None, max_length=2000)


class ReviewResolution(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    decision: Literal["approved", "rejected", "merged", "escalated"]
    resolution_notes: str = Field(..., max_length=2000)


class ReviewItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    application_number: str
    applicant_name: str
    hold_reason: Literal["duplicate_detected", "eligibility_conflict", "credit_dispute", "missing_information"]
    priority: Literal["low", "medium", "high", "urgent"]
    status: Literal["pending", "in_progress", "resolved"]
    assigned_to: Optional[str] = None
    assigned_to_name: Optional[str] = None
    details: Optional[str] = None
    resolution_notes: Optional[str] = None
    resolution_decision: Optional[Literal["approved", "rejected", "merged", "escalated"]] = None
    sla_due_date: datetime
    is_overdue: bool
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ReviewQueueListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ReviewItemResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Transfer Credit Schemas
class TransferCreditCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    application_id: str
    source_institution: str = Field(..., max_length=255)
    course_code: str = Field(..., max_length=20)
    course_name: str = Field(..., max_length=255)
    credit_hours: float = Field(..., ge=0.5, le=12)
    grade: Optional[str] = Field(default=None, max_length=5)
    equivalent_course_code: Optional[str] = Field(default=None, max_length=20)
    equivalent_course_name: Optional[str] = Field(default=None, max_length=255)


class TransferCreditUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    source_institution: Optional[str] = Field(default=None, max_length=255)
    course_code: Optional[str] = Field(default=None, max_length=20)
    course_name: Optional[str] = Field(default=None, max_length=255)
    credit_hours: Optional[float] = Field(default=None, ge=0.5, le=12)
    grade: Optional[str] = Field(default=None, max_length=5)
    equivalent_course_code: Optional[str] = Field(default=None, max_length=20)
    equivalent_course_name: Optional[str] = Field(default=None, max_length=255)
    validation_status: Optional[Literal["pending", "validated", "rejected", "needs_review"]] = None


class TransferCreditResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    source_institution: str
    course_code: str
    course_name: str
    credit_hours: float
    grade: Optional[str] = None
    equivalent_course_code: Optional[str] = None
    equivalent_course_name: Optional[str] = None
    validation_status: Literal["pending", "validated", "rejected", "needs_review"]
    validation_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class TransferCreditListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TransferCreditResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class StatusBreakdown(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    draft: int = 0
    submitted: int = 0
    under_review: int = 0
    approved: int = 0
    rejected: int = 0
    withdrawn: int = 0


class IntakeChannelBreakdown(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    manual_entry: int = 0
    self_service: int = 0
    document_upload: int = 0
    common_app: int = 0
    state_clearinghouse: int = 0


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_applications: int
    applications_this_month: int
    pending_review: int
    overdue_reviews: int
    approved_this_month: int
    rejected_this_month: int
    average_processing_days: float
    status_breakdown: StatusBreakdown
    intake_channel_breakdown: IntakeChannelBreakdown